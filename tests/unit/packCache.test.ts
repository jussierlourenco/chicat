import crypto from 'node:crypto';
import { IDBFactory } from 'fake-indexeddb';
import { describe, expect, it, vi, beforeEach, afterEach } from 'vitest';
import { AppIdbRepository } from '@/adapters/idb';
import {
  activateStagedPackAtBoundary,
  downloadAndVerifyPack,
  verifyPackIntegrity,
} from '@/adapters/packCache';
import type { PackManifest } from '@/domain/types';

function makeInMemoryCaches() {
  const store = new Map<string, Map<string, Response>>();
  const norm = (req: RequestInfo | URL) =>
    req instanceof Request ? new URL(req.url).pathname : String(req);
  return {
    async open(name: string) {
      let bucket = store.get(name);
      if (!bucket) {
        bucket = new Map();
        store.set(name, bucket);
      }
      return {
        async put(req: RequestInfo | URL, res: Response) {
          bucket!.set(norm(req), res.clone());
        },
        async match(req: RequestInfo | URL) {
          const hit = bucket!.get(norm(req));
          return hit ? hit.clone() : undefined;
        },
        async keys() {
          return Array.from(bucket!.keys()).map((k) => new Request(`http://localhost${k}`));
        },
      };
    },
    async has(name: string) {
      return store.has(name);
    },
    async delete(name: string) {
      return store.delete(name);
    },
    _store: store,
  };
}

function sha256(buf: Uint8Array): string {
  return crypto.createHash('sha256').update(buf).digest('hex');
}

function makeFixtureFetch(version: 'v1' | 'v2') {
  const assetBytes = new TextEncoder().encode(`synthetic-asset-${version}`);
  const audioBytes = new TextEncoder().encode(`synthetic-audio-${version}`);
  const thirdBytes = new TextEncoder().encode(`synthetic-bg-${version}`);
  const manifest: PackManifest = {
    version,
    schemaVersion: 1,
    engineVersion: '1.0.0',
    assets: [
      {
        id: 'a1',
        path: `/packs/${version}/a1.png`,
        sha256: sha256(assetBytes),
        bytes: assetBytes.byteLength,
        mime: 'image/png',
        provenanceId: 'synthetic-test',
      },
      {
        id: 'a2',
        path: `/packs/${version}/a2.mp3`,
        sha256: sha256(audioBytes),
        bytes: audioBytes.byteLength,
        mime: 'audio/mpeg',
        provenanceId: 'synthetic-test',
      },
      {
        id: 'a3',
        path: `/packs/${version}/a3.png`,
        sha256: sha256(thirdBytes),
        bytes: thirdBytes.byteLength,
        mime: 'image/png',
        provenanceId: 'synthetic-test',
      },
    ],
  };

  const map = new Map<string, Uint8Array>([
    [`/packs/${version}/manifest.json`, new TextEncoder().encode(JSON.stringify(manifest))],
    [`/packs/${version}/a1.png`, assetBytes],
    [`/packs/${version}/a2.mp3`, audioBytes],
    [`/packs/${version}/a3.png`, thirdBytes],
  ]);

  return vi.fn(async (input: RequestInfo | URL) => {
    const url = String(input);
    const hit = map.get(url);
    if (!hit) return new Response('Not Found', { status: 404 });
    return new Response(hit as BodyInit, { status: 200 });
  });
}

describe('packCache offline integrity and update boundaries (T-OFF02, T-OFF03, T-UPD01)', () => {
  let cachesMock: ReturnType<typeof makeInMemoryCaches>;

  beforeEach(() => {
    cachesMock = makeInMemoryCaches();
    vi.stubGlobal('caches', cachesMock);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('T-OFF02: preserves existing v1 pack on corrupt hash, interrupted download, and quota exceeded', async () => {
    const repo = new AppIdbRepository(new IDBFactory());
    vi.stubGlobal('fetch', makeFixtureFetch('v1'));

    const initial = await downloadAndVerifyPack(repo, 'v1', { activateImmediately: true });
    expect(initial.ready).toBe(true);
    expect(initial.activeVersion).toBe('v1');
    expect(initial.verifiedAssets).toBe(3);

    vi.stubGlobal('fetch', makeFixtureFetch('v2'));

    const corrupt = await downloadAndVerifyPack(repo, 'v2', { simulateCorruptHash: true });
    expect(corrupt.ready).toBe(true);
    expect(corrupt.activeVersion).toBe('v1');
    expect(corrupt.reason).toContain('SHA-256');
    expect(await cachesMock.has('lea-pack-staging')).toBe(false);

    const interrupted = await downloadAndVerifyPack(repo, 'v2', { simulateInterrupted: true });
    expect(interrupted.ready).toBe(true);
    expect(interrupted.activeVersion).toBe('v1');
    expect(interrupted.reason).toContain('interrompido');

    const quota = await downloadAndVerifyPack(repo, 'v2', { simulateQuotaExceeded: true });
    expect(quota.ready).toBe(true);
    expect(quota.activeVersion).toBe('v1');
    expect(quota.reason).toContain('QuotaExceededError');
  });

  it('T-OFF03: never claims ready when CacheStorage or IDB pack record is missing', async () => {
    const repo = new AppIdbRepository(new IDBFactory());
    vi.stubGlobal('fetch', makeFixtureFetch('v1'));

    await downloadAndVerifyPack(repo, 'v1', { activateImmediately: true });
    expect((await verifyPackIntegrity(repo)).ready).toBe(true);

    // Missing CacheStorage
    await cachesMock.delete('lea-pack-ready-v1');
    const missingCache = await verifyPackIntegrity(repo);
    expect(missingCache.ready).toBe(false);
    expect(missingCache.state).toBe('failed');

    // Re-download, then simulate missing IDB activePack metadata
    await downloadAndVerifyPack(repo, 'v1', { activateImmediately: true });
    await repo.setMetadata('activePack', '');
    const missingIdb = await verifyPackIntegrity(repo);
    expect(missingIdb.ready).toBe(false);
  });

  it('T-UPD01: blocks activation during active run and activates cleanly at mission boundary', async () => {
    const repo = new AppIdbRepository(new IDBFactory());
    vi.stubGlobal('fetch', makeFixtureFetch('v1'));
    await downloadAndVerifyPack(repo, 'v1', { activateImmediately: true });

    const now = '2026-12-14T14:30:00.000Z';
    await repo.createProfileWithSettings({
      profile: { id: 'p1', avatarId: 'kitten-sage', createdAt: now, level: 'intro' },
      settings: {
        profileId: 'p1',
        voiceVolume: 0.9,
        musicVolume: 0.4,
        sfxVolume: 0.8,
        reducedMotion: false,
        support: 'auto',
        sessionMinutes: 20,
        timezone: 'America/Sao_Paulo',
        pinHash: 'h',
        pinSalt: 's',
        pinParams: { algorithm: 'PBKDF2', hash: 'SHA-256', iterations: 1000 },
        updatedAt: now,
      },
    });
    await repo.startOrResumeSession('p1', 's1', now);
    const run = await repo.startRun({
      id: 'r1',
      profileId: 'p1',
      missionId: 'M09',
      packVersion: 'v1',
      sessionId: 's1',
      seed: 1,
      nowIso: now,
    });

    vi.stubGlobal('fetch', makeFixtureFetch('v2'));
    const staged = await downloadAndVerifyPack(repo, 'v2', { activateImmediately: false });
    expect(staged.activeVersion).toBe('v1');
    expect(staged.stagedVersion).toBe('v2');

    // Mid-mission activation must be blocked
    const blocked = await activateStagedPackAtBoundary(repo, 'v2');
    expect(blocked.ok).toBe(false);

    // Finish mission -> boundary activation succeeds
    await repo.setRunStatus(run.id, 'completed', now);
    const activated = await activateStagedPackAtBoundary(repo, 'v2');
    expect(activated).toEqual({ ok: true, activeVersion: 'v2' });
  });
});
