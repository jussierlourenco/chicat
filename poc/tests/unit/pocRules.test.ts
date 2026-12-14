import { describe, expect, it } from 'vitest';
import {
  advanceRunAfterAttempt,
  computeAttemptId,
  evaluateAttemptIdempotency,
  validatePackManifest,
} from '@/domain/pocRules';
import type { PackAssetEntry, PackManifest, PocAttempt, PocRun } from '@/domain/pocTypes';

const VALID_SHA256 = 'a'.repeat(64);
const VALID_SHA256_ALT = '0123456789abcdef'.repeat(4);

function makeAsset(overrides: Partial<PackAssetEntry> = {}): PackAssetEntry {
  return {
    id: 'asset-word-cat',
    path: '/packs/v1/audio/cat.mp3',
    sha256: VALID_SHA256,
    bytes: 4096,
    mime: 'audio/mpeg',
    provenanceId: 'prov-synthetic-001',
    ...overrides,
  };
}

function makeManifest(overrides: Partial<PackManifest> = {}): PackManifest {
  return {
    version: '1.0.0-poc',
    schemaVersion: 1,
    engineVersion: '0.1.0',
    assets: [makeAsset()],
    ...overrides,
  };
}

function makeRun(overrides: Partial<PocRun> = {}): PocRun {
  return {
    id: 'run-001',
    missionId: 'mission-animals',
    packVersion: '1.0.0-poc',
    stepIndex: 0,
    totalSteps: 3,
    nextAttemptOrdinal: 1,
    status: 'active',
    updatedAt: '2026-01-01T00:00:00.000Z',
    ...overrides,
  };
}

function makeAttempt(overrides: Partial<PocAttempt> = {}): PocAttempt {
  return {
    id: 'run-001:item-cat:1',
    runId: 'run-001',
    itemId: 'item-cat',
    ordinal: 1,
    stepIndex: 0,
    selectedOptionId: 'opt-cat',
    correct: true,
    occurredAt: '2026-01-01T00:00:01.000Z',
    ...overrides,
  };
}

describe('computeAttemptId', () => {
  it('formats attempt id as runId:itemId:ordinal', () => {
    expect(computeAttemptId('run-abc', 'item-1', 1)).toBe('run-abc:item-1:1');
    expect(computeAttemptId('run-abc', 'item-2', 4)).toBe('run-abc:item-2:4');
  });

  it('produces distinct ids when runId, itemId, or ordinal differs', () => {
    const base = computeAttemptId('run-1', 'item-1', 1);
    expect(computeAttemptId('run-2', 'item-1', 1)).not.toBe(base);
    expect(computeAttemptId('run-1', 'item-2', 1)).not.toBe(base);
    expect(computeAttemptId('run-1', 'item-1', 2)).not.toBe(base);
  });
});

describe('validatePackManifest', () => {
  it('accepts a valid manifest with one or more compliant assets', () => {
    const manifest = makeManifest({
      assets: [
        makeAsset({ id: 'asset-1', path: '/packs/v1/manifest.json', sha256: VALID_SHA256 }),
        makeAsset({
          id: 'asset-2',
          path: '/packs/v1/images/apple.png',
          sha256: VALID_SHA256_ALT,
          bytes: 1024,
          mime: 'image/png',
          provenanceId: 'prov-synthetic-002',
        }),
      ],
    });
    expect(validatePackManifest(manifest)).toBe(true);
  });

  it('rejects duplicate asset ids', () => {
    const manifest = makeManifest({
      assets: [
        makeAsset({ id: 'dup-id', path: '/packs/v1/a.mp3' }),
        makeAsset({ id: 'dup-id', path: '/packs/v1/b.mp3' }),
      ],
    });
    expect(validatePackManifest(manifest)).toBe(false);
  });

  it('rejects bad sha256 hashes (wrong length, uppercase hex, non-hex)', () => {
    expect(
      validatePackManifest(
        makeManifest({ assets: [makeAsset({ sha256: 'a'.repeat(63) })] })
      )
    ).toBe(false);

    expect(
      validatePackManifest(
        makeManifest({ assets: [makeAsset({ sha256: 'A'.repeat(64) })] })
      )
    ).toBe(false);

    expect(
      validatePackManifest(
        makeManifest({ assets: [makeAsset({ sha256: 'g'.repeat(64) })] })
      )
    ).toBe(false);
  });

  it('rejects paths not starting with /packs/', () => {
    expect(
      validatePackManifest(
        makeManifest({ assets: [makeAsset({ path: 'packs/v1/a.mp3' })] })
      )
    ).toBe(false);

    expect(
      validatePackManifest(
        makeManifest({ assets: [makeAsset({ path: '/assets/v1/a.mp3' })] })
      )
    ).toBe(false);

    expect(
      validatePackManifest(
        makeManifest({ assets: [makeAsset({ path: '/packs' })] })
      )
    ).toBe(false);
  });

  it('rejects malformed top-level or asset fields', () => {
    expect(validatePackManifest(null)).toBe(false);
    expect(validatePackManifest('not-an-object')).toBe(false);
    expect(validatePackManifest(makeManifest({ version: '' }))).toBe(false);
    expect(validatePackManifest(makeManifest({ schemaVersion: 1.5 }))).toBe(false);
    expect(validatePackManifest(makeManifest({ assets: [] }))).toBe(false);
    expect(
      validatePackManifest(makeManifest({ assets: [makeAsset({ bytes: 0 })] }))
    ).toBe(false);
    expect(
      validatePackManifest(makeManifest({ assets: [makeAsset({ mime: '' })] }))
    ).toBe(false);
    expect(
      validatePackManifest(makeManifest({ assets: [makeAsset({ provenanceId: '' })] }))
    ).toBe(false);
    expect(
      validatePackManifest(makeManifest({ assets: [makeAsset({ id: '' })] }))
    ).toBe(false);
  });
});

describe('evaluateAttemptIdempotency', () => {
  it('returns new when no existing attempt is found', () => {
    const candidate = makeAttempt();
    expect(evaluateAttemptIdempotency(undefined, candidate)).toBe('new');
  });

  it('returns idempotent when semantic attempt payload matches existing record', () => {
    const existing = makeAttempt({ occurredAt: '2026-01-01T00:00:01.000Z' });
    const candidate = makeAttempt({ occurredAt: '2026-01-01T00:05:00.000Z' });
    expect(evaluateAttemptIdempotency(existing, candidate)).toBe('idempotent');
  });

  it('returns conflict when any payload field differs from existing record', () => {
    const existing = makeAttempt();

    expect(
      evaluateAttemptIdempotency(existing, makeAttempt({ selectedOptionId: 'opt-dog' }))
    ).toBe('conflict');
    expect(
      evaluateAttemptIdempotency(existing, makeAttempt({ correct: false }))
    ).toBe('conflict');
    expect(
      evaluateAttemptIdempotency(existing, makeAttempt({ stepIndex: 1 }))
    ).toBe('conflict');
    expect(
      evaluateAttemptIdempotency(existing, makeAttempt({ itemId: 'item-dog' }))
    ).toBe('conflict');
    expect(
      evaluateAttemptIdempotency(existing, makeAttempt({ ordinal: 2 }))
    ).toBe('conflict');
    expect(
      evaluateAttemptIdempotency(existing, makeAttempt({ runId: 'run-002' }))
    ).toBe('conflict');
  });
});

describe('advanceRunAfterAttempt', () => {
  it('keeps current stepIndex and active status on incorrect attempt while incrementing ordinal', () => {
    const run = makeRun({ stepIndex: 1, totalSteps: 3, nextAttemptOrdinal: 2, status: 'active' });
    const nowIso = '2026-01-01T00:01:00.000Z';

    const next = advanceRunAfterAttempt(run, false, nowIso);

    expect(next).toEqual({
      ...run,
      stepIndex: 1,
      nextAttemptOrdinal: 3,
      status: 'active',
      updatedAt: nowIso,
    });
    expect(run.nextAttemptOrdinal).toBe(2);
  });

  it('advances stepIndex and stays active on correct attempt before final step', () => {
    const run = makeRun({ stepIndex: 0, totalSteps: 3, nextAttemptOrdinal: 1, status: 'active' });
    const nowIso = '2026-01-01T00:02:00.000Z';

    const next = advanceRunAfterAttempt(run, true, nowIso);

    expect(next).toEqual({
      ...run,
      stepIndex: 1,
      nextAttemptOrdinal: 2,
      status: 'active',
      updatedAt: nowIso,
    });
  });

  it('marks run completed when correct attempt reaches totalSteps', () => {
    const run = makeRun({ stepIndex: 2, totalSteps: 3, nextAttemptOrdinal: 4, status: 'active' });
    const nowIso = '2026-01-01T00:03:00.000Z';

    const next = advanceRunAfterAttempt(run, true, nowIso);

    expect(next).toEqual({
      ...run,
      stepIndex: 3,
      nextAttemptOrdinal: 5,
      status: 'completed',
      updatedAt: nowIso,
    });
  });

  it('clamps stepIndex at totalSteps if already at totalSteps', () => {
    const run = makeRun({ stepIndex: 3, totalSteps: 3, nextAttemptOrdinal: 5, status: 'completed' });
    const nowIso = '2026-01-01T00:04:00.000Z';

    const next = advanceRunAfterAttempt(run, true, nowIso);

    expect(next.stepIndex).toBe(3);
    expect(next.status).toBe('completed');
    expect(next.nextAttemptOrdinal).toBe(6);
  });
});
