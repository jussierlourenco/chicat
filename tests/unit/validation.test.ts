import { describe, expect, it } from 'vitest';
import type {
  AttemptRecord,
  BackupEnvelope,
  PackManifest,
  ProfileRecord,
  SettingsRecord,
} from '@/domain/types';
import {
  BACKUP_ENVELOPE_VERSION,
  ENGINE_VERSION,
  SCHEMA_VERSION,
  canonicalStringify,
  computeAttemptId,
  evaluateAttemptIdempotency,
  validateBackupEnvelopeStructure,
  validatePackManifest,
  validateProfile,
  validateSettingsBounds,
} from '@/domain/validation';

const SAMPLE_SHA256 = 'a'.repeat(64);
const SAMPLE_ISO = '2026-12-14T12:00:00.000Z';

function makeValidProfile(overrides: Partial<ProfileRecord> = {}): ProfileRecord {
  return {
    id: 'profile-1',
    nickname: 'Leo',
    avatarId: 'avatar-cat',
    createdAt: SAMPLE_ISO,
    level: 'intro',
    ...overrides,
  };
}

function makeValidSettings(overrides: Partial<SettingsRecord> = {}): SettingsRecord {
  return {
    profileId: 'profile-1',
    voiceVolume: 0.8,
    musicVolume: 0.4,
    sfxVolume: 0.7,
    reducedMotion: false,
    support: 'auto',
    sessionMinutes: 15,
    timezone: 'America/Sao_Paulo',
    pinHash: 'hash',
    pinSalt: 'salt',
    pinParams: { algorithm: 'PBKDF2', hash: 'SHA-256', iterations: 100_000 },
    updatedAt: SAMPLE_ISO,
    ...overrides,
  };
}

function makeValidManifest(overrides: Partial<PackManifest> = {}): PackManifest {
  return {
    version: '1.0.0',
    schemaVersion: 1,
    engineVersion: ENGINE_VERSION,
    assets: [
      {
        id: 'asset-hello',
        path: '/packs/1.0.0/audio/hello.mp3',
        sha256: SAMPLE_SHA256,
        bytes: 1024,
        mime: 'audio/mpeg',
        provenanceId: 'prov-synthetic-01',
      },
    ],
    ...overrides,
  };
}

function makeValidEnvelope(mutator?: (env: BackupEnvelope) => void): BackupEnvelope {
  const env: BackupEnvelope = {
    version: BACKUP_ENVELOPE_VERSION,
    schemaVersion: SCHEMA_VERSION,
    exportedAt: SAMPLE_ISO,
    checksum: SAMPLE_SHA256,
    data: {
      profile: makeValidProfile(),
      settings: {
        profileId: 'profile-1',
        voiceVolume: 0.8,
        musicVolume: 0.5,
        sfxVolume: 0.6,
        reducedMotion: true,
        support: 'pt',
        sessionMinutes: 20,
        timezone: 'America/Sao_Paulo',
        updatedAt: SAMPLE_ISO,
      },
      sessions: [
        {
          id: 'sess-1',
          profileId: 'profile-1',
          startedAt: SAMPLE_ISO,
          lastActiveAt: SAMPLE_ISO,
          activeMs: 5000,
          state: 'active',
        },
      ],
      runs: [
        {
          id: 'run-1',
          profileId: 'profile-1',
          missionId: 'M01',
          packVersion: '1.0.0',
          sessionId: 'sess-1',
          stepIndex: 1,
          nextAttemptOrdinal: 2,
          status: 'active',
          seed: 42,
          updatedAt: SAMPLE_ISO,
        },
      ],
      attempts: [
        {
          id: computeAttemptId('run-1', 'item-1', 1),
          profileId: 'profile-1',
          runId: 'run-1',
          sessionId: 'sess-1',
          itemId: 'item-1',
          wordId: 'W001',
          skill: 'listening',
          selectedOptionId: 'opt-a',
          correct: true,
          assistance: 'none',
          firstAttempt: true,
          occurredAt: SAMPLE_ISO,
          localDay: '2026-12-14',
          activeMs: 1200,
          engineVersion: ENGINE_VERSION,
        },
      ],
      mastery: [
        {
          profileId: 'profile-1',
          wordId: 'W001',
          skill: 'listening',
          stage: 1,
          dueDay: '2026-12-15',
          independentSuccessCount: 1,
          lastAttemptAt: SAMPLE_ISO,
          state: 'practicing',
        },
      ],
      completions: [
        {
          profileId: 'profile-1',
          missionId: 'M01',
          completedAt: SAMPLE_ISO,
          firstRunId: 'run-1',
          packVersion: '1.0.0',
        },
      ],
      rewards: [
        {
          profileId: 'profile-1',
          rewardId: 'badge-01',
          sourceMissionId: 'M01',
          earnedAt: SAMPLE_ISO,
          equipped: false,
        },
      ],
      metadata: [{ key: 'schemaVersion', value: 1 }],
    },
  };
  if (mutator) mutator(env);
  return env;
}

describe('validateProfile', () => {
  it('accepts valid profiles across all learner levels and optional nickname', () => {
    expect(validateProfile(makeValidProfile({ level: 'intro' }))).toBe(true);
    expect(validateProfile(makeValidProfile({ level: 'basic', nickname: undefined }))).toBe(true);
    expect(validateProfile(makeValidProfile({ level: 'advanced', nickname: 'Mia' }))).toBe(true);
  });

  it('rejects non-objects, arrays, and unknown or dangerous keys', () => {
    expect(validateProfile(null)).toBe(false);
    expect(validateProfile([])).toBe(false);
    expect(validateProfile('profile-1')).toBe(false);
    expect(validateProfile({ ...makeValidProfile(), extra: 'nope' })).toBe(false);

    const withProto = JSON.parse(
      '{"id":"p1","avatarId":"a1","createdAt":"2026-12-14T12:00:00.000Z","level":"intro","__proto__":{"admin":true}}'
    );
    expect(validateProfile(withProto)).toBe(false);
    expect(validateProfile({ ...makeValidProfile(), constructor: 'x' })).toBe(false);
  });

  it('rejects invalid fields, lengths, dates, levels, and script payloads', () => {
    expect(validateProfile(makeValidProfile({ id: '' }))).toBe(false);
    expect(validateProfile(makeValidProfile({ id: 'a'.repeat(65) }))).toBe(false);
    expect(validateProfile(makeValidProfile({ nickname: '   ' }))).toBe(false);
    expect(validateProfile(makeValidProfile({ nickname: 'a'.repeat(25) }))).toBe(false);
    expect(validateProfile(makeValidProfile({ nickname: '<script>alert(1)</script>' }))).toBe(false);
    expect(validateProfile(makeValidProfile({ avatarId: '' }))).toBe(false);
    expect(validateProfile(makeValidProfile({ avatarId: 'javascript:alert(1)' }))).toBe(false);
    expect(validateProfile(makeValidProfile({ createdAt: 'not-a-date' }))).toBe(false);
    expect(validateProfile({ ...makeValidProfile(), level: 'master' })).toBe(false);
  });
});

describe('validateSettingsBounds', () => {
  it('accepts valid boundary values', () => {
    expect(
      validateSettingsBounds(
        makeValidSettings({
          voiceVolume: 0,
          musicVolume: 1,
          sfxVolume: 0.5,
          reducedMotion: true,
          support: 'en',
          sessionMinutes: 5,
        })
      )
    ).toBe(true);
    expect(validateSettingsBounds(makeValidSettings({ sessionMinutes: 30, support: 'pt' }))).toBe(true);
  });

  it('rejects out-of-range volumes, invalid sessionMinutes, invalid support, and unsafe timezone', () => {
    expect(validateSettingsBounds(makeValidSettings({ voiceVolume: -0.01 }))).toBe(false);
    expect(validateSettingsBounds(makeValidSettings({ musicVolume: 1.01 }))).toBe(false);
    expect(validateSettingsBounds(makeValidSettings({ sfxVolume: Number.NaN }))).toBe(false);
    expect(validateSettingsBounds({ ...makeValidSettings(), reducedMotion: 'yes' as unknown as boolean })).toBe(false);
    expect(validateSettingsBounds({ ...makeValidSettings(), support: 'es' as unknown as 'auto' })).toBe(false);
    expect(validateSettingsBounds(makeValidSettings({ sessionMinutes: 4 }))).toBe(false);
    expect(validateSettingsBounds(makeValidSettings({ sessionMinutes: 31 }))).toBe(false);
    expect(validateSettingsBounds(makeValidSettings({ sessionMinutes: 12.5 }))).toBe(false);
    expect(validateSettingsBounds(makeValidSettings({ timezone: '' }))).toBe(false);
    expect(validateSettingsBounds(makeValidSettings({ timezone: 'a'.repeat(81) }))).toBe(false);
    expect(validateSettingsBounds(makeValidSettings({ timezone: '<script>x</script>' }))).toBe(false);
  });
});

describe('validatePackManifest', () => {
  it('accepts a valid pack manifest', () => {
    expect(validatePackManifest(makeValidManifest())).toBe(true);
    expect(validatePackManifest(makeValidManifest({ schemaVersion: 0 }))).toBe(true);
  });

  it('rejects malformed manifests, path mismatches, duplicate asset IDs, and bad hashes/bytes', () => {
    expect(validatePackManifest(null)).toBe(false);
    expect(validatePackManifest(makeValidManifest({ version: '' }))).toBe(false);
    expect(validatePackManifest(makeValidManifest({ schemaVersion: -1 }))).toBe(false);
    expect(validatePackManifest(makeValidManifest({ schemaVersion: 1.5 }))).toBe(false);
    expect(validatePackManifest(makeValidManifest({ assets: [] }))).toBe(false);

    const baseAsset = makeValidManifest().assets[0];
    expect(
      validatePackManifest(
        makeValidManifest({
          assets: [baseAsset, { ...baseAsset }],
        })
      )
    ).toBe(false);
    expect(
      validatePackManifest(
        makeValidManifest({
          assets: [{ ...baseAsset, path: '/packs/2.0.0/audio/hello.mp3' }],
        })
      )
    ).toBe(false);
    expect(
      validatePackManifest(
        makeValidManifest({
          assets: [{ ...baseAsset, sha256: 'XYZ' }],
        })
      )
    ).toBe(false);
    expect(
      validatePackManifest(
        makeValidManifest({
          assets: [{ ...baseAsset, bytes: 0 }],
        })
      )
    ).toBe(false);
    expect(
      validatePackManifest(
        makeValidManifest({
          assets: [{ ...baseAsset, mime: '' }],
        })
      )
    ).toBe(false);
    expect(
      validatePackManifest(
        makeValidManifest({
          assets: [{ ...baseAsset, provenanceId: '' }],
        })
      )
    ).toBe(false);
  });
});

describe('canonicalStringify', () => {
  it('serializes objects with sorted keys deterministically and omits undefined values', () => {
    const a = { z: 1, a: { d: 4, c: 3 }, u: undefined, arr: [3, 1, 2] };
    const b = { arr: [3, 1, 2], a: { c: 3, d: 4 }, z: 1 };
    expect(canonicalStringify(a)).toBe(canonicalStringify(b));
    expect(canonicalStringify(a)).toBe('{"a":{"c":3,"d":4},"arr":[3,1,2],"z":1}');
  });

  it('handles primitives and null consistently', () => {
    expect(canonicalStringify(null)).toBe('null');
    expect(canonicalStringify(true)).toBe('true');
    expect(canonicalStringify(42)).toBe('42');
    expect(canonicalStringify('hello')).toBe('"hello"');
  });
});

describe('validateBackupEnvelopeStructure (including T-SEC02)', () => {
  it('accepts a valid complete backup envelope', () => {
    const res = validateBackupEnvelopeStructure(makeValidEnvelope());
    expect(res.ok).toBe(true);
  });

  it('T-SEC02: rejects unknown keys at envelope, payload, and record levels', () => {
    const envWithExtra = makeValidEnvelope() as unknown as Record<string, unknown>;
    envWithExtra.unexpected = true;
    expect(validateBackupEnvelopeStructure(envWithExtra).ok).toBe(false);

    const dataWithExtra = makeValidEnvelope((e) => {
      (e.data as unknown as Record<string, unknown>).extra = 123;
    });
    expect(validateBackupEnvelopeStructure(dataWithExtra).ok).toBe(false);

    const runWithExtra = makeValidEnvelope((e) => {
      (e.data.runs[0] as unknown as Record<string, unknown>).rogue = 'x';
    });
    expect(validateBackupEnvelopeStructure(runWithExtra).ok).toBe(false);
  });

  it('T-SEC02: rejects <script>, javascript:, inline handlers, and eval( payloads anywhere in the tree', () => {
    const payloads = [
      '<script>alert(1)</script>',
      '<SCRIPT src="x">',
      'javascript:alert(1)',
      'onerror=alert(1)',
      'onload=steal()',
      'eval(something)',
    ];
    for (const bad of payloads) {
      const env = makeValidEnvelope((e) => {
        e.data.profile.nickname = bad;
      });
      const res = validateBackupEnvelopeStructure(env);
      expect(res.ok).toBe(false);
    }

    const deepEnv = makeValidEnvelope((e) => {
      e.data.rewards[0].rewardId = 'javascript:void(0)';
    });
    expect(validateBackupEnvelopeStructure(deepEnv).ok).toBe(false);
  });

  it('T-SEC02: rejects __proto__, constructor, and prototype keys parsed from JSON', () => {
    const baseJson = JSON.stringify(makeValidEnvelope());
    const parsedProto = JSON.parse(baseJson.replace('"metadata":[', '"__proto__":{"polluted":true},"metadata":['));
    expect(validateBackupEnvelopeStructure(parsedProto).ok).toBe(false);

    const parsedConstructor = JSON.parse(baseJson.replace('"metadata":[', '"constructor":{},"metadata":['));
    expect(validateBackupEnvelopeStructure(parsedConstructor).ok).toBe(false);

    const envPrototype = makeValidEnvelope();
    Object.defineProperty(envPrototype.data.profile, 'prototype', {
      value: {},
      enumerable: true,
    });
    expect(validateBackupEnvelopeStructure(envPrototype).ok).toBe(false);
  });

  it('T-SEC02: rejects PIN fields (pinHash, pinSalt, pinParams) inside backup settings', () => {
    for (const pinKey of ['pinHash', 'pinSalt', 'pinParams'] as const) {
      const env = makeValidEnvelope((e) => {
        (e.data.settings as unknown as Record<string, unknown>)[pinKey] = 'secret';
      });
      const res = validateBackupEnvelopeStructure(env);
      expect(res.ok).toBe(false);
    }
  });

  it('T-SEC02: rejects orphan runs, orphan attempts, and orphan completions', () => {
    const orphanRun = makeValidEnvelope((e) => {
      e.data.runs[0].sessionId = 'missing-session';
    });
    expect(validateBackupEnvelopeStructure(orphanRun).ok).toBe(false);

    const crossProfileRun = makeValidEnvelope((e) => {
      e.data.runs[0].profileId = 'other-profile';
    });
    expect(validateBackupEnvelopeStructure(crossProfileRun).ok).toBe(false);

    const orphanAttemptRun = makeValidEnvelope((e) => {
      e.data.attempts[0].runId = 'missing-run';
      e.data.attempts[0].id = computeAttemptId('missing-run', 'item-1', 1);
    });
    expect(validateBackupEnvelopeStructure(orphanAttemptRun).ok).toBe(false);

    const orphanAttemptSession = makeValidEnvelope((e) => {
      e.data.attempts[0].sessionId = 'missing-session';
    });
    expect(validateBackupEnvelopeStructure(orphanAttemptSession).ok).toBe(false);

    const invalidAttemptId = makeValidEnvelope((e) => {
      e.data.attempts[0].id = 'run-1:item-1:0';
    });
    expect(validateBackupEnvelopeStructure(invalidAttemptId).ok).toBe(false);

    const orphanCompletion = makeValidEnvelope((e) => {
      e.data.completions[0].firstRunId = 'missing-run';
    });
    expect(validateBackupEnvelopeStructure(orphanCompletion).ok).toBe(false);
  });

  it('T-SEC02: rejects >1 active run per profile while allowing 1 active + paused/completed', () => {
    const twoActive = makeValidEnvelope((e) => {
      e.data.runs.push({
        ...e.data.runs[0],
        id: 'run-2',
        missionId: 'M02',
        status: 'active',
      });
    });
    expect(validateBackupEnvelopeStructure(twoActive).ok).toBe(false);

    const activePlusCompleted = makeValidEnvelope((e) => {
      e.data.runs.push({
        ...e.data.runs[0],
        id: 'run-2',
        missionId: 'M02',
        status: 'completed',
      });
    });
    expect(validateBackupEnvelopeStructure(activePlusCompleted).ok).toBe(true);
  });

  it('T-SEC02: rejects invalid versions, bad checksum format, and out-of-bounds mastery/dates', () => {
    expect(
      validateBackupEnvelopeStructure(
        makeValidEnvelope((e) => {
          e.version = 2;
        })
      ).ok
    ).toBe(false);
    expect(
      validateBackupEnvelopeStructure(
        makeValidEnvelope((e) => {
          e.schemaVersion = 99;
        })
      ).ok
    ).toBe(false);
    expect(
      validateBackupEnvelopeStructure(
        makeValidEnvelope((e) => {
          e.checksum = 'not-sha256';
        })
      ).ok
    ).toBe(false);
    expect(
      validateBackupEnvelopeStructure(
        makeValidEnvelope((e) => {
          e.data.mastery[0].stage = 6;
        })
      ).ok
    ).toBe(false);
    expect(
      validateBackupEnvelopeStructure(
        makeValidEnvelope((e) => {
          e.data.attempts[0].localDay = '14-12-2026';
        })
      ).ok
    ).toBe(false);
  });
});

describe('evaluateAttemptIdempotency', () => {
  const baseAttempt: AttemptRecord = {
    id: computeAttemptId('run-1', 'item-1', 1),
    profileId: 'profile-1',
    runId: 'run-1',
    sessionId: 'sess-1',
    itemId: 'item-1',
    wordId: 'W001',
    skill: 'listening',
    selectedOptionId: 'opt-a',
    correct: true,
    assistance: 'none',
    firstAttempt: true,
    occurredAt: SAMPLE_ISO,
    localDay: '2026-12-14',
    activeMs: 900,
    engineVersion: ENGINE_VERSION,
  };

  it('distinguishes new, idempotent, and conflicting attempts', () => {
    expect(evaluateAttemptIdempotency(undefined, baseAttempt)).toBe('new');
    expect(evaluateAttemptIdempotency(baseAttempt, { ...baseAttempt, activeMs: 1200 })).toBe('idempotent');
    expect(evaluateAttemptIdempotency(baseAttempt, { ...baseAttempt, selectedOptionId: 'opt-b' })).toBe('conflict');
  });
});
