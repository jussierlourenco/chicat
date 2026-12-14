import { validatePackManifest } from '@/domain/pocRules';
import type { PackManifest, PackVerificationResult } from '@/domain/pocTypes';
import type { PocIdbAdapter } from './idb';

const STAGING_CACHE = 'lea-poc-pack-staging';
const READY_CACHE_PREFIX = 'lea-poc-pack-ready-';

async function sha256Hex(buffer: ArrayBuffer): Promise<string> {
  const hashBuffer = await crypto.subtle.digest('SHA-256', buffer);
  return Array.from(new Uint8Array(hashBuffer))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

export async function downloadAndVerifyPack(
  idb: PocIdbAdapter,
  manifestUrl = '/packs/poc-v1/manifest.json',
  options?: { simulateCorruptedHash?: boolean }
): Promise<PackVerificationResult> {
  if (typeof caches === 'undefined') {
    return {
      ready: false,
      state: 'failed',
      version: null,
      verifiedAssets: 0,
      totalAssets: 0,
      reason: 'CacheStorage unavailable',
    };
  }

  const manifestRes = await fetch(manifestUrl, { cache: 'no-store' });
  if (!manifestRes.ok) {
    return {
      ready: false,
      state: 'failed',
      version: null,
      verifiedAssets: 0,
      totalAssets: 0,
      reason: `Manifest fetch failed (${manifestRes.status})`,
    };
  }

  const manifestBuffer = await manifestRes.arrayBuffer();
  const manifestHash = await sha256Hex(manifestBuffer);
  const parsed = JSON.parse(new TextDecoder().decode(manifestBuffer)) as unknown;

  if (!validatePackManifest(parsed)) {
    return {
      ready: false,
      state: 'failed',
      version: null,
      verifiedAssets: 0,
      totalAssets: 0,
      reason: 'Invalid pack manifest schema',
    };
  }

  const manifest: PackManifest = parsed;
  await caches.delete(STAGING_CACHE);
  const staging = await caches.open(STAGING_CACHE);
  const readyCacheName = `${READY_CACHE_PREFIX}${manifest.version}`;

  let totalBytes = 0;
  let verifiedCount = 0;

  try {
    for (let i = 0; i < manifest.assets.length; i += 1) {
      const asset = manifest.assets[i];
      const res = await fetch(asset.path, { cache: 'no-store' });
      if (!res.ok) {
        throw new Error(`Asset fetch failed for ${asset.path}: ${res.status}`);
      }
      const bytes = await res.arrayBuffer();
      const expectedHash =
        options?.simulateCorruptedHash && i === 0 ? '0'.repeat(64) : asset.sha256;
      const actualHash = await sha256Hex(bytes);

      if (bytes.byteLength !== asset.bytes || actualHash !== expectedHash) {
        throw new Error(`Integrity check failed for ${asset.id}`);
      }

      await staging.put(
        asset.path,
        new Response(bytes, {
          status: 200,
          headers: { 'Content-Type': asset.mime },
        })
      );
      totalBytes += bytes.byteLength;
      verifiedCount += 1;
    }

    await staging.put(
      manifestUrl,
      new Response(manifestBuffer, {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      })
    );

    const readyCache = await caches.open(readyCacheName);
    const stagingKeys = await staging.keys();
    for (const req of stagingKeys) {
      const cachedRes = await staging.match(req);
      if (cachedRes) {
        await readyCache.put(req, cachedRes);
      }
    }
    await caches.delete(STAGING_CACHE);

    await idb.savePack({
      version: manifest.version,
      manifestHash,
      state: 'ready',
      cachedAt: new Date().toISOString(),
      byteSize: totalBytes,
      schemaVersion: manifest.schemaVersion,
    });

    return {
      ready: true,
      state: 'ready',
      version: manifest.version,
      verifiedAssets: verifiedCount,
      totalAssets: manifest.assets.length,
    };
  } catch (err) {
    await caches.delete(STAGING_CACHE);
    const existingReady = await verifyOfflinePackIntegrity(idb);
    return {
      ready: existingReady.ready,
      state: existingReady.ready ? 'ready' : 'failed',
      version: existingReady.version,
      verifiedAssets: existingReady.verifiedAssets,
      totalAssets: manifest.assets.length,
      reason: err instanceof Error ? err.message : 'Staging verification failed',
    };
  }
}

export async function verifyOfflinePackIntegrity(idb: PocIdbAdapter): Promise<PackVerificationResult> {
  const activeVersion = await idb.getActivePackVersion();
  if (!activeVersion || typeof caches === 'undefined') {
    return {
      ready: false,
      state: 'missing',
      version: null,
      verifiedAssets: 0,
      totalAssets: 0,
      reason: 'No active pack in IndexedDB',
    };
  }

  const record = await idb.getPack(activeVersion);
  if (!record || record.state !== 'ready') {
    return {
      ready: false,
      state: 'missing',
      version: activeVersion,
      verifiedAssets: 0,
      totalAssets: 0,
      reason: 'Pack not marked ready in IndexedDB',
    };
  }

  const readyCacheName = `${READY_CACHE_PREFIX}${activeVersion}`;
  const hasCache = await caches.has(readyCacheName);
  if (!hasCache) {
    return {
      ready: false,
      state: 'failed',
      version: activeVersion,
      verifiedAssets: 0,
      totalAssets: 0,
      reason: 'Ready CacheStorage evicted or missing',
    };
  }

  const cache = await caches.open(readyCacheName);
  const manifestRes = await cache.match(`/packs/${activeVersion}/manifest.json`);
  if (!manifestRes) {
    return {
      ready: false,
      state: 'failed',
      version: activeVersion,
      verifiedAssets: 0,
      totalAssets: 0,
      reason: 'Cached manifest missing',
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
        version: activeVersion,
        verifiedAssets: verified,
        totalAssets: manifest.assets.length,
        reason: `Cached asset missing: ${asset.path}`,
      };
    }
    verified += 1;
  }

  return {
    ready: true,
    state: 'ready',
    version: activeVersion,
    verifiedAssets: verified,
    totalAssets: manifest.assets.length,
  };
}
