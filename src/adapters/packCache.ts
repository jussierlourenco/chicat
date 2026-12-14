import type { PackManifest, PackVerificationResult } from '@/domain/types';
import { validatePackManifest } from '@/domain/validation';
import type { AppIdbRepository } from '@/adapters/idb';

const STAGING_CACHE = 'lea-pack-staging';
const READY_CACHE_PREFIX = 'lea-pack-ready-';

async function sha256HexBuffer(buffer: ArrayBuffer): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', buffer);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

export async function downloadAndVerifyPack(
  repo: AppIdbRepository,
  version: 'v1' | 'v2',
  options?: {
    activateImmediately?: boolean;
    simulateCorruptHash?: boolean;
    simulateQuotaExceeded?: boolean;
    simulateInterrupted?: boolean;
  }
): Promise<PackVerificationResult> {
  const activeBefore = (await repo.getMetadata('activePack')) as string | null;
  const stagedBefore = (await repo.getMetadata('stagedPack')) as string | null;

  if (typeof caches === 'undefined') {
    return {
      ready: false,
      state: 'failed',
      activeVersion: activeBefore,
      stagedVersion: stagedBefore,
      verifiedAssets: 0,
      totalAssets: 0,
      reason: 'CacheStorage indisponível',
    };
  }

  const manifestUrl = `/packs/${version}/manifest.json`;
  const manifestRes = await fetch(manifestUrl, { cache: 'no-store' });
  if (!manifestRes.ok) {
    return {
      ready: false,
      state: 'failed',
      activeVersion: activeBefore,
      stagedVersion: stagedBefore,
      verifiedAssets: 0,
      totalAssets: 0,
      reason: `Falha ao baixar manifesto (${manifestRes.status})`,
    };
  }

  const manifestBuf = await manifestRes.arrayBuffer();
  const manifestHash = await sha256HexBuffer(manifestBuf);
  const parsed = JSON.parse(new TextDecoder().decode(manifestBuf)) as unknown;
  if (!validatePackManifest(parsed)) {
    return {
      ready: false,
      state: 'failed',
      activeVersion: activeBefore,
      stagedVersion: stagedBefore,
      verifiedAssets: 0,
      totalAssets: 0,
      reason: 'Manifesto inválido',
    };
  }

  const manifest: PackManifest = parsed;
  await caches.delete(STAGING_CACHE);
  const staging = await caches.open(STAGING_CACHE);
  const readyCacheName = `${READY_CACHE_PREFIX}${version}`;

  let totalBytes = 0;

  try {
    if (options?.simulateQuotaExceeded) {
      throw new Error('QuotaExceededError simulado: espaço insuficiente no dispositivo');
    }

    for (let i = 0; i < manifest.assets.length; i += 1) {
      if (options?.simulateInterrupted && i === 2) {
        throw new Error('Download interrompido no meio da transferência');
      }
      const asset = manifest.assets[i];
      const res = await fetch(asset.path, { cache: 'no-store' });
      if (!res.ok) throw new Error(`Erro HTTP ${res.status} em ${asset.path}`);
      const buf = await res.arrayBuffer();
      const expected = options?.simulateCorruptHash && i === 0 ? 'f'.repeat(64) : asset.sha256;
      const actual = await sha256HexBuffer(buf);

      if (buf.byteLength !== asset.bytes || actual !== expected) {
        throw new Error(`Integridade SHA-256 falhou para ${asset.id}`);
      }

      await staging.put(
        asset.path,
        new Response(buf, { status: 200, headers: { 'Content-Type': asset.mime } })
      );
      totalBytes += buf.byteLength;
    }

    await staging.put(
      manifestUrl,
      new Response(manifestBuf, { status: 200, headers: { 'Content-Type': 'application/json' } })
    );

    const readyCache = await caches.open(readyCacheName);
    const keys = await staging.keys();
    for (const req of keys) {
      const item = await staging.match(req);
      if (item) await readyCache.put(req, item);
    }
    await caches.delete(STAGING_CACHE);

    const activate = options?.activateImmediately ?? (activeBefore === null);
    await repo.savePackRecord(
      {
        version,
        manifestHash,
        state: 'ready',
        cachedAt: new Date().toISOString(),
        byteSize: totalBytes,
        schemaVersion: manifest.schemaVersion,
      },
      { activate, stage: !activate }
    );

    return verifyPackIntegrity(repo);
  } catch (err) {
    await caches.delete(STAGING_CACHE);
    const current = await verifyPackIntegrity(repo);
    return {
      ...current,
      reason: err instanceof Error ? err.message : 'Falha ao verificar pacote',
    };
  }
}

export async function activateStagedPackAtBoundary(
  repo: AppIdbRepository,
  version: string
): Promise<{ ok: true; activeVersion: string } | { ok: false; reason: string }> {
  const activeRun = await getAnyOpenRun(repo);
  if (activeRun && activeRun.status === 'active') {
    return { ok: false, reason: 'Missão em andamento — ativação permitida apenas entre missões.' };
  }
  const pack = await repo.getPackRecord(version);
  if (!pack || pack.state !== 'ready') {
    return { ok: false, reason: `Pacote ${version} não está íntegro (ready).` };
  }
  await repo.setMetadata('activePack', version);
  await repo.setMetadata('stagedPack', '');
  return { ok: true, activeVersion: version };
}

async function getAnyOpenRun(repo: AppIdbRepository) {
  const primary = await repo.getPrimaryProfile();
  if (!primary) return null;
  return repo.getActiveRun(primary.profile.id);
}

export async function verifyPackIntegrity(repo: AppIdbRepository): Promise<PackVerificationResult> {
  const activeVersion = (await repo.getMetadata('activePack')) as string | null;
  const stagedRaw = (await repo.getMetadata('stagedPack')) as string | null;
  const stagedVersion = stagedRaw && stagedRaw.length > 0 ? stagedRaw : null;

  if (!activeVersion || typeof caches === 'undefined') {
    return {
      ready: false,
      state: 'missing',
      activeVersion: null,
      stagedVersion,
      verifiedAssets: 0,
      totalAssets: 0,
      reason: 'Nenhum pacote ativo registrado em IndexedDB.',
    };
  }

  const record = await repo.getPackRecord(activeVersion);
  if (!record || record.state !== 'ready') {
    return {
      ready: false,
      state: 'failed',
      activeVersion,
      stagedVersion,
      verifiedAssets: 0,
      totalAssets: 0,
      reason: 'Registro do pacote ausente ou inválido em IndexedDB.',
    };
  }

  const cacheName = `${READY_CACHE_PREFIX}${activeVersion}`;
  if (!(await caches.has(cacheName))) {
    return {
      ready: false,
      state: 'failed',
      activeVersion,
      stagedVersion,
      verifiedAssets: 0,
      totalAssets: 0,
      reason: 'CacheStorage do pacote ausente ou removido pelo navegador.',
    };
  }

  const cache = await caches.open(cacheName);
  const manifestRes = await cache.match(`/packs/${activeVersion}/manifest.json`);
  if (!manifestRes) {
    return {
      ready: false,
      state: 'failed',
      activeVersion,
      stagedVersion,
      verifiedAssets: 0,
      totalAssets: 0,
      reason: 'Manifesto ausente no CacheStorage.',
    };
  }

  const manifest = (await manifestRes.json()) as PackManifest;
  let verified = 0;
  for (const asset of manifest.assets) {
    const hit = await cache.match(asset.path);
    if (!hit) {
      return {
        ready: false,
        state: 'failed',
        activeVersion,
        stagedVersion,
        verifiedAssets: verified,
        totalAssets: manifest.assets.length,
        reason: `Asset ausente no cache: ${asset.path}`,
      };
    }
    verified += 1;
  }

  return {
    ready: true,
    state: 'ready',
    activeVersion,
    stagedVersion,
    verifiedAssets: verified,
    totalAssets: manifest.assets.length,
  };
}
