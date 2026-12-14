import { describe, expect, it } from 'vitest';
import { IDBFactory } from 'fake-indexeddb';
import type {
  AttemptRecord,
  CompletionRecord,
  MasteryRecord,
  ProfileRecord,
  RewardRecord,
  SessionRecord,
  SettingsRecord,
  SkillKind,
} from '@/domain/types';
import { computeParentDashboardMetrics } from '@/domain/learning/dashboard';
import { AppIdbRepository, DB_NAME } from '@/adapters/idb';
import { derivePinHash } from '@/adapters/pinCrypto';

const TODAY = '2026-12-14';
const NOW_ISO = '2026-12-14T12:00:00.000Z';
const PROFILE_ID = 'profile-synth-parent';

function makeAttempt(params: {
  ordinal: number;
  wordId: string;
  skill: SkillKind;
  activeMs: number;
}): AttemptRecord {
  return {
    id: `run-synth:item-${params.ordinal}:${params.ordinal}`,
    profileId: PROFILE_ID,
    runId: 'run-synth',
    sessionId: 'sess-1',
    itemId: `item-${params.ordinal}`,
    wordId: params.wordId,
    skill: params.skill,
    selectedOptionId: 'opt-a',
    correct: true,
    assistance: 'none',
    firstAttempt: true,
    occurredAt: NOW_ISO,
    localDay: TODAY,
    activeMs: params.activeMs,
    engineVersion: '1.0.0',
  };
}

function makeMastery(params: {
  wordId: string;
  skill: SkillKind;
  state: MasteryRecord['state'];
  dueDay: string;
}): MasteryRecord {
  return {
    profileId: PROFILE_ID,
    wordId: params.wordId,
    skill: params.skill,
    stage: params.state === 'consolidated' ? 3 : params.state === 'practicing' ? 1 : 0,
    dueDay: params.dueDay,
    independentSuccessCount: params.state === 'consolidated' ? 3 : 1,
    lastAttemptAt: NOW_ISO,
    state: params.state,
  };
}

function createRepo(): AppIdbRepository {
  const factory = new IDBFactory();
  return new AppIdbRepository(factory, `${DB_NAME}-dashboard-test`);
}

async function seedProfileSessionAndReward(repo: AppIdbRepository, rewardId: string): Promise<void> {
  const pinCreds = await derivePinHash('1234', new Uint8Array(16).fill(3), 1_000);
  const profile: ProfileRecord = {
    id: PROFILE_ID,
    nickname: 'Pip',
    avatarId: 'avatar-fox',
    createdAt: NOW_ISO,
    level: 'intro',
  };
  const settings: SettingsRecord = {
    profileId: PROFILE_ID,
    voiceVolume: 0.9,
    musicVolume: 0.3,
    sfxVolume: 0.7,
    reducedMotion: false,
    support: 'auto',
    sessionMinutes: 15,
    timezone: 'America/Sao_Paulo',
    pinHash: pinCreds.pinHash,
    pinSalt: pinCreds.pinSalt,
    pinParams: pinCreds.pinParams,
    updatedAt: NOW_ISO,
  };

  await repo.createProfileWithSettings({ profile, settings });
  await repo.startOrResumeSession(PROFILE_ID, 'sess-synth-1', NOW_ISO);
  await repo.startRun({
    id: 'run-synth-1',
    profileId: PROFILE_ID,
    missionId: 'M01',
    packVersion: '1.0.0',
    sessionId: 'sess-synth-1',
    seed: 42,
    nowIso: NOW_ISO,
  });

  const outcome = await repo.commitAttemptAtomic({
    runId: 'run-synth-1',
    itemId: 'item-1',
    wordId: 'W001',
    skill: 'listening',
    ordinal: 1,
    selectedOptionId: 'opt-1',
    correct: true,
    assistance: 'none',
    firstAttempt: true,
    activeMs: 1_500,
    localDay: TODAY,
    nowIso: NOW_ISO,
    totalSteps: 1,
    rewardId,
  });

  expect(outcome.status).toBe('committed');
}

describe('T-PARENT01: Parent dashboard metrics (computeParentDashboardMetrics)', () => {
  it('produces hasData: false, zeroed counts, and activeTimeMs: 0 for empty data', () => {
    const metrics = computeParentDashboardMetrics({
      sessions: [],
      attempts: [],
      mastery: [],
      completions: [],
      rewards: [],
      today: TODAY,
    });

    expect(metrics.hasData).toBe(false);
    expect(metrics.totalCatalogWords).toBe(50);
    expect(metrics.totalCatalogMissions).toBe(20);
    expect(metrics.wordsPresented).toBe(0);
    expect(metrics.wordsPracticing).toBe(0);
    expect(metrics.wordsConsolidatedGlobal).toBe(0);
    expect(metrics.readingConsolidated).toBe(0);
    expect(metrics.dueReviewsCount).toBe(0);
    expect(metrics.completedMissionsCount).toBe(0);
    expect(metrics.earnedRewardsCount).toBe(0);
    expect(metrics.totalAttempts).toBe(0);
    expect(metrics.activeTimeMs).toBe(0);
    expect(metrics.bySkill).toEqual({
      listening: { presented: 0, practicing: 0, consolidated: 0 },
      reading: { presented: 0, practicing: 0, consolidated: 0 },
      recall: { presented: 0, practicing: 0, consolidated: 0 },
    });
    expect(metrics.wordSummaries).toEqual([]);
  });

  it('aggregates 10 attempts across distinct words/skills without double-counting activeMs and separates reading from global consolidation', () => {
    const sessions: SessionRecord[] = [
      {
        id: 'sess-1',
        profileId: PROFILE_ID,
        startedAt: NOW_ISO,
        lastActiveAt: NOW_ISO,
        activeMs: 42_000,
        state: 'ended',
        endedAt: NOW_ISO,
      },
      {
        id: 'sess-2',
        profileId: PROFILE_ID,
        startedAt: NOW_ISO,
        lastActiveAt: NOW_ISO,
        activeMs: 18_000,
        state: 'active',
      },
    ];

    // 10 attempts across 5 distinct words (W001..W005), each carrying activeMs: 5_000 (50_000 total)
    // which must NOT be added to sessions.activeMs (60_000 total).
    const attempts: AttemptRecord[] = [
      makeAttempt({ ordinal: 1, wordId: 'W001', skill: 'listening', activeMs: 5_000 }),
      makeAttempt({ ordinal: 2, wordId: 'W001', skill: 'recall', activeMs: 5_000 }),
      makeAttempt({ ordinal: 3, wordId: 'W001', skill: 'reading', activeMs: 5_000 }),
      makeAttempt({ ordinal: 4, wordId: 'W002', skill: 'listening', activeMs: 5_000 }),
      makeAttempt({ ordinal: 5, wordId: 'W002', skill: 'recall', activeMs: 5_000 }),
      makeAttempt({ ordinal: 6, wordId: 'W003', skill: 'listening', activeMs: 5_000 }),
      makeAttempt({ ordinal: 7, wordId: 'W003', skill: 'reading', activeMs: 5_000 }),
      makeAttempt({ ordinal: 8, wordId: 'W004', skill: 'reading', activeMs: 5_000 }),
      makeAttempt({ ordinal: 9, wordId: 'W004', skill: 'recall', activeMs: 5_000 }),
      makeAttempt({ ordinal: 10, wordId: 'W005', skill: 'listening', activeMs: 5_000 }),
    ];

    const mastery: MasteryRecord[] = [
      // W001: listening + recall + reading consolidated => global consolidated + reading consolidated (2 due <= today)
      makeMastery({ wordId: 'W001', skill: 'listening', state: 'consolidated', dueDay: '2026-12-10' }),
      makeMastery({ wordId: 'W001', skill: 'recall', state: 'consolidated', dueDay: '2026-12-14' }),
      makeMastery({ wordId: 'W001', skill: 'reading', state: 'consolidated', dueDay: '2026-12-20' }),
      // W002: listening + recall consolidated => global consolidated (0 due <= today)
      makeMastery({ wordId: 'W002', skill: 'listening', state: 'consolidated', dueDay: '2026-12-18' }),
      makeMastery({ wordId: 'W002', skill: 'recall', state: 'consolidated', dueDay: '2026-12-19' }),
      // W003: listening + reading consolidated, recall unseen => NOT global consolidated, reading consolidated (1 due <= today)
      makeMastery({ wordId: 'W003', skill: 'listening', state: 'consolidated', dueDay: '2026-12-13' }),
      makeMastery({ wordId: 'W003', skill: 'reading', state: 'consolidated', dueDay: '2026-12-22' }),
      // W004: reading consolidated alone + recall practicing => NOT global consolidated, reading consolidated (1 due <= today)
      makeMastery({ wordId: 'W004', skill: 'reading', state: 'consolidated', dueDay: '2026-12-14' }),
      makeMastery({ wordId: 'W004', skill: 'recall', state: 'practicing', dueDay: '2026-12-15' }),
      // W005: listening presented => NOT global consolidated (0 due <= today)
      makeMastery({ wordId: 'W005', skill: 'listening', state: 'presented', dueDay: '2026-12-15' }),
    ];

    const completions: CompletionRecord[] = [
      {
        profileId: PROFILE_ID,
        missionId: 'M01',
        completedAt: NOW_ISO,
        firstRunId: 'run-synth',
        packVersion: '1.0.0',
      },
    ];

    const rewards: RewardRecord[] = [
      {
        profileId: PROFILE_ID,
        rewardId: 'badge-m01',
        sourceMissionId: 'M01',
        earnedAt: NOW_ISO,
        equipped: false,
      },
    ];

    const metrics = computeParentDashboardMetrics({
      sessions,
      attempts,
      mastery,
      completions,
      rewards,
      today: TODAY,
    });

    expect(metrics.hasData).toBe(true);
    expect(metrics.totalAttempts).toBe(10);
    expect(metrics.totalCatalogWords).toBe(50);
    // 5 distinct words presented out of 50
    expect(metrics.wordsPresented).toBe(5);
    // Only W001 and W002 have BOTH listening AND recall consolidated
    expect(metrics.wordsConsolidatedGlobal).toBe(2);
    // W003, W004, W005 are in progress
    expect(metrics.wordsPracticing).toBe(3);
    // W001, W003, W004 have reading consolidated (W003 & W004 did not increment wordsConsolidatedGlobal)
    expect(metrics.readingConsolidated).toBe(3);
    // Sums sessions.activeMs ONLY (42_000 + 18_000 = 60_000), never adding attempts.activeMs
    expect(metrics.activeTimeMs).toBe(60_000);
    // Only mastery rows with dueDay <= '2026-12-14': W001:listening, W001:recall, W003:listening, W004:reading
    expect(metrics.dueReviewsCount).toBe(4);
    expect(metrics.completedMissionsCount).toBe(1);
    expect(metrics.earnedRewardsCount).toBe(1);

    expect(metrics.bySkill).toEqual({
      listening: { presented: 1, practicing: 0, consolidated: 3 },
      reading: { presented: 0, practicing: 0, consolidated: 3 },
      recall: { presented: 0, practicing: 1, consolidated: 2 },
    });

    expect(metrics.wordSummaries.map((w) => [w.wordId, w.consolidatedGlobal, w.dueSoonestDay])).toEqual([
      ['W001', true, '2026-12-10'],
      ['W002', true, '2026-12-18'],
      ['W003', false, '2026-12-13'],
      ['W004', false, '2026-12-14'],
      ['W005', false, '2026-12-15'],
    ]);
  });
});

describe('FR-008: AppIdbRepository.toggleRewardEquipped with fake-indexeddb', () => {
  it('returns null when the reward or profile does not exist', async () => {
    const repo = createRepo();
    await seedProfileSessionAndReward(repo, 'badge-m01');

    const missingReward = await repo.toggleRewardEquipped(PROFILE_ID, 'badge-missing');
    expect(missingReward).toBeNull();

    const wrongProfile = await repo.toggleRewardEquipped('profile-unknown', 'badge-m01');
    expect(wrongProfile).toBeNull();
  });

  it('toggles equipped boolean persistently in IndexedDB', async () => {
    const repo = createRepo();
    await seedProfileSessionAndReward(repo, 'badge-m01');

    const initialSnapshot = await repo.readExportSnapshot();
    expect(initialSnapshot?.rewards).toHaveLength(1);
    expect(initialSnapshot?.rewards[0]?.equipped).toBe(false);

    const equippedTrue = await repo.toggleRewardEquipped(PROFILE_ID, 'badge-m01');
    expect(equippedTrue).not.toBeNull();
    expect(equippedTrue?.equipped).toBe(true);

    const afterEquipSnapshot = await repo.readExportSnapshot();
    expect(afterEquipSnapshot?.rewards[0]?.equipped).toBe(true);

    const equippedFalse = await repo.toggleRewardEquipped(PROFILE_ID, 'badge-m01');
    expect(equippedFalse).not.toBeNull();
    expect(equippedFalse?.equipped).toBe(false);

    const afterUnequipSnapshot = await repo.readExportSnapshot();
    expect(afterUnequipSnapshot?.rewards[0]?.equipped).toBe(false);
  });
});
