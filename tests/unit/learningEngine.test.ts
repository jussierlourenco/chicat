import { describe, expect, it } from 'vitest';
import { IDBFactory } from 'fake-indexeddb';
import type { AttemptRecord, MasteryRecord, ProfileRecord, SettingsRecord, SkillKind } from '@/domain/types';
import { ENGINE_VERSION } from '@/domain/validation';
import {
  addCalendarDays,
  compareCalendarDays,
  createFixedClock,
  createSystemClock,
  parseCalendarDay,
  toLocalCalendarDay,
} from '@/domain/learning/clock';
import {
  MAX_REVIEW_ITEMS_PER_SESSION,
  STAGE_INTERVAL_DAYS,
  applyAttemptToMastery,
  replayMasteryFromAttempts,
  selectDueReviews,
  type LearningAttemptInput,
} from '@/domain/learning/engine';
import { AppIdbRepository, DB_NAME } from '@/adapters/idb';

const PROFILE_ID = 'profile-synth-le';
const D0 = '2026-03-01';

function makeAttemptInput(overrides: Partial<LearningAttemptInput> = {}): LearningAttemptInput {
  const localDay = overrides.localDay ?? D0;
  return {
    id: overrides.id ?? `att-${Math.random().toString(36).slice(2, 10)}`,
    profileId: overrides.profileId ?? PROFILE_ID,
    wordId: overrides.wordId ?? 'W001',
    skill: overrides.skill ?? 'listening',
    contextId: overrides.contextId ?? 'M01',
    correct: overrides.correct ?? true,
    assistance: overrides.assistance ?? 'none',
    firstAttempt: overrides.firstAttempt ?? true,
    localDay,
    occurredAt: overrides.occurredAt ?? `${localDay}T14:00:00.000Z`,
  };
}

function makeMasteryRecord(overrides: Partial<MasteryRecord> = {}): MasteryRecord {
  return {
    profileId: PROFILE_ID,
    wordId: 'W001',
    skill: 'listening',
    stage: 1,
    dueDay: D0,
    independentSuccessCount: 1,
    lastEvidenceDay: '2026-02-28',
    lastContextId: 'M01',
    eligibleContextIds: ['M01'],
    lastAttemptAt: '2026-02-28T14:00:00.000Z',
    state: 'practicing',
    ...overrides,
  };
}

function createRepo(suffix: string): AppIdbRepository {
  const factory = new IDBFactory();
  return new AppIdbRepository(factory, `${DB_NAME}-le-${suffix}`);
}

async function seedRepoProfile(repo: AppIdbRepository, profileId = PROFILE_ID, sessionId = 'sess-le-1'): Promise<void> {
  const nowIso = '2026-03-01T12:00:00.000Z';
  const profile: ProfileRecord = {
    id: profileId,
    nickname: 'Scout',
    avatarId: 'avatar-owl',
    createdAt: nowIso,
    level: 'intro',
  };
  const settings: SettingsRecord = {
    profileId,
    voiceVolume: 0.9,
    musicVolume: 0.3,
    sfxVolume: 0.7,
    reducedMotion: false,
    support: 'auto',
    sessionMinutes: 15,
    timezone: 'America/Sao_Paulo',
    pinHash: '0'.repeat(64),
    pinSalt: 'a'.repeat(32),
    pinParams: { algorithm: 'PBKDF2', hash: 'SHA-256', iterations: 1000 },
    updatedAt: nowIso,
  };
  await repo.createProfileWithSettings({ profile, settings });
  await repo.startOrResumeSession(profileId, sessionId, nowIso);
}

describe('T-LE01: Spaced repetition stage progression D0 -> D1 -> D4 -> D11 -> D25 -> D55 -> +30d', () => {
  it('progresses through stages 0..5 with exact intervals and consolidates at stage 4 when >=2 distinct contexts exist', () => {
    expect(STAGE_INTERVAL_DAYS).toEqual([0, 1, 3, 7, 14, 30]);

    const d1 = addCalendarDays(D0, 1);
    const d4 = addCalendarDays(d1, 3);
    const d11 = addCalendarDays(d4, 7);
    const d25 = addCalendarDays(d11, 14);
    const d55 = addCalendarDays(d25, 30);
    const d85 = addCalendarDays(d55, 30);

    // D0 -> stage 1, due D1
    const r1 = applyAttemptToMastery(undefined, makeAttemptInput({ id: 'a1', localDay: D0, contextId: 'M01' }));
    expect(r1.promoted).toBe(true);
    expect(r1.demoted).toBe(false);
    expect(r1.mastery.stage).toBe(1);
    expect(r1.mastery.dueDay).toBe(d1);
    expect(r1.mastery.independentSuccessCount).toBe(1);
    expect(r1.mastery.state).toBe('practicing');
    expect(r1.mastery.eligibleContextIds).toEqual(['M01']);

    // D1 -> stage 2, due D4
    const r2 = applyAttemptToMastery(r1.mastery, makeAttemptInput({ id: 'a2', localDay: d1, contextId: 'M01' }));
    expect(r2.promoted).toBe(true);
    expect(r2.mastery.stage).toBe(2);
    expect(r2.mastery.dueDay).toBe(d4);
    expect(r2.mastery.independentSuccessCount).toBe(2);
    expect(r2.mastery.state).toBe('practicing');

    // D4 -> stage 3, due D11
    const r3 = applyAttemptToMastery(r2.mastery, makeAttemptInput({ id: 'a3', localDay: d4, contextId: 'M01' }));
    expect(r3.promoted).toBe(true);
    expect(r3.mastery.stage).toBe(3);
    expect(r3.mastery.dueDay).toBe(d11);
    expect(r3.mastery.independentSuccessCount).toBe(3);
    expect(r3.mastery.state).toBe('practicing');

    // D11 -> stage 4, due D25, consolidated with 2nd distinct context M02
    const r4 = applyAttemptToMastery(r3.mastery, makeAttemptInput({ id: 'a4', localDay: d11, contextId: 'M02' }));
    expect(r4.promoted).toBe(true);
    expect(r4.mastery.stage).toBe(4);
    expect(r4.mastery.dueDay).toBe(d25);
    expect(r4.mastery.independentSuccessCount).toBe(4);
    expect(r4.mastery.eligibleContextIds).toEqual(['M01', 'M02']);
    expect(r4.mastery.state).toBe('consolidated');

    // D25 -> stage 5, due D55
    const r5 = applyAttemptToMastery(r4.mastery, makeAttemptInput({ id: 'a5', localDay: d25, contextId: 'M02' }));
    expect(r5.promoted).toBe(true);
    expect(r5.mastery.stage).toBe(5);
    expect(r5.mastery.dueDay).toBe(d55);
    expect(r5.mastery.independentSuccessCount).toBe(5);
    expect(r5.mastery.state).toBe('consolidated');

    // D55 -> stays stage 5, due +30 days (D85)
    const r6 = applyAttemptToMastery(r5.mastery, makeAttemptInput({ id: 'a6', localDay: d55, contextId: 'M03' }));
    expect(r6.promoted).toBe(false);
    expect(r6.demoted).toBe(false);
    expect(r6.mastery.stage).toBe(5);
    expect(r6.mastery.dueDay).toBe(d85);
    expect(r6.mastery.independentSuccessCount).toBe(6);
    expect(r6.mastery.eligibleContextIds).toEqual(['M01', 'M02', 'M03']);
    expect(r6.mastery.state).toBe('consolidated');
  });
});

describe('T-LE02: Same-day repetitions do not inflate stage or postpone dueDay', () => {
  it('keeps stage=1 and dueDay=D1 across 3 independent repetitions on D0', () => {
    const d1 = addCalendarDays(D0, 1);

    const first = applyAttemptToMastery(
      undefined,
      makeAttemptInput({ id: 'same-1', localDay: D0, occurredAt: `${D0}T10:00:00.000Z`, contextId: 'M01' })
    );
    expect(first.promoted).toBe(true);
    expect(first.mastery.stage).toBe(1);
    expect(first.mastery.dueDay).toBe(d1);
    expect(first.mastery.independentSuccessCount).toBe(1);

    const second = applyAttemptToMastery(
      first.mastery,
      makeAttemptInput({ id: 'same-2', localDay: D0, occurredAt: `${D0}T11:00:00.000Z`, contextId: 'M02' })
    );
    expect(second.promoted).toBe(false);
    expect(second.demoted).toBe(false);
    expect(second.mastery.stage).toBe(1);
    expect(second.mastery.dueDay).toBe(d1);
    expect(second.mastery.independentSuccessCount).toBe(1);
    expect(second.mastery.eligibleContextIds).toEqual(['M01']);
    expect(second.mastery.lastContextId).toBe('M02');

    const third = applyAttemptToMastery(
      second.mastery,
      makeAttemptInput({ id: 'same-3', localDay: D0, occurredAt: `${D0}T12:00:00.000Z`, contextId: 'M03' })
    );
    expect(third.promoted).toBe(false);
    expect(third.demoted).toBe(false);
    expect(third.mastery.stage).toBe(1);
    expect(third.mastery.dueDay).toBe(d1);
    expect(third.mastery.independentSuccessCount).toBe(1);
    expect(third.mastery.lastEvidenceDay).toBe(D0);
    expect(third.mastery.state).toBe('practicing');
  });
});

describe('T-LE03: Demotion on independent failure, no recovery via assisted correct, and consolidated removal', () => {
  it('demotes stage 2 -> stage 1 with dueDay=D5 on D4 failure, and assisted correct does not recover or promote', () => {
    const d1 = addCalendarDays(D0, 1);
    const d4 = addCalendarDays(d1, 3);
    const d5 = addCalendarDays(d4, 1);

    const stage2Record = makeMasteryRecord({
      stage: 2,
      dueDay: d4,
      independentSuccessCount: 2,
      lastEvidenceDay: d1,
      eligibleContextIds: ['M01'],
      state: 'practicing',
    });

    // Independent failure on D4 -> demotes to stage 1, due D5
    const failed = applyAttemptToMastery(
      stage2Record,
      makeAttemptInput({
        id: 'fail-d4',
        localDay: d4,
        correct: false,
        assistance: 'none',
        firstAttempt: true,
        contextId: 'M01',
      })
    );
    expect(failed.demoted).toBe(true);
    expect(failed.promoted).toBe(false);
    expect(failed.mastery.stage).toBe(1);
    expect(failed.mastery.dueDay).toBe(d5);
    expect(failed.mastery.lastEvidenceDay).toBe(d4);
    expect(failed.mastery.state).toBe('practicing');

    // Subsequent assisted correct on D4 (hint) does not recover stage or promote
    const hintedSameDay = applyAttemptToMastery(
      failed.mastery,
      makeAttemptInput({
        id: 'hint-d4',
        localDay: d4,
        correct: true,
        assistance: 'hint',
        firstAttempt: false,
        contextId: 'M02',
      })
    );
    expect(hintedSameDay.promoted).toBe(false);
    expect(hintedSameDay.demoted).toBe(false);
    expect(hintedSameDay.mastery.stage).toBe(1);
    expect(hintedSameDay.mastery.dueDay).toBe(d5);

    // Assisted correct on D5 (when due) with assistance: 'hint' does NOT recover or promote
    const hintedWhenDue = applyAttemptToMastery(
      hintedSameDay.mastery,
      makeAttemptInput({
        id: 'hint-d5',
        localDay: d5,
        correct: true,
        assistance: 'hint',
        firstAttempt: true,
        contextId: 'M02',
      })
    );
    expect(hintedWhenDue.promoted).toBe(false);
    expect(hintedWhenDue.demoted).toBe(false);
    expect(hintedWhenDue.mastery.stage).toBe(1);
    expect(hintedWhenDue.mastery.dueDay).toBe(d5);

    // Correct with firstAttempt: false on D5 (even with assistance: 'none') does NOT promote
    const retryWhenDue = applyAttemptToMastery(
      hintedWhenDue.mastery,
      makeAttemptInput({
        id: 'retry-d5',
        localDay: d5,
        correct: true,
        assistance: 'none',
        firstAttempt: false,
        contextId: 'M02',
      })
    );
    expect(retryWhenDue.promoted).toBe(false);
    expect(retryWhenDue.demoted).toBe(false);
    expect(retryWhenDue.mastery.stage).toBe(1);
    expect(retryWhenDue.mastery.dueDay).toBe(d5);
  });

  it('removes consolidated state upon independent failure at stage 4 (and stage 5)', () => {
    const d11 = addCalendarDays(D0, 11);
    const d25 = addCalendarDays(d11, 14);
    const d26 = addCalendarDays(d25, 1);

    const consolidatedStage4 = makeMasteryRecord({
      stage: 4,
      dueDay: d25,
      independentSuccessCount: 4,
      lastEvidenceDay: d11,
      lastContextId: 'M02',
      eligibleContextIds: ['M01', 'M02'],
      state: 'consolidated',
    });

    const failedAtStage4 = applyAttemptToMastery(
      consolidatedStage4,
      makeAttemptInput({
        id: 'fail-s4',
        localDay: d25,
        correct: false,
        assistance: 'none',
        firstAttempt: true,
        contextId: 'M02',
      })
    );

    expect(failedAtStage4.demoted).toBe(true);
    expect(failedAtStage4.mastery.stage).toBe(3);
    expect(failedAtStage4.mastery.dueDay).toBe(d26);
    expect(failedAtStage4.mastery.state).toBe('practicing');

    // Stage 5 consolidated failure demotes to stage 4 and also clears consolidated
    const d55 = addCalendarDays(d25, 30);
    const d56 = addCalendarDays(d55, 1);
    const consolidatedStage5 = makeMasteryRecord({
      stage: 5,
      dueDay: d55,
      independentSuccessCount: 5,
      lastEvidenceDay: d25,
      lastContextId: 'M02',
      eligibleContextIds: ['M01', 'M02'],
      state: 'consolidated',
    });

    const failedAtStage5 = applyAttemptToMastery(
      consolidatedStage5,
      makeAttemptInput({
        id: 'fail-s5',
        localDay: d55,
        correct: false,
        assistance: 'none',
        firstAttempt: true,
        contextId: 'M02',
      })
    );

    expect(failedAtStage5.demoted).toBe(true);
    expect(failedAtStage5.mastery.stage).toBe(4);
    expect(failedAtStage5.mastery.dueDay).toBe(d56);
    expect(failedAtStage5.mastery.state).toBe('practicing');
  });
});

describe('T-LE04: Multi-context consolidation requires >= 2 eligible distinct contexts', () => {
  it('stays practicing at stage 4+ with only 1 contextId and consolidates only on a 2nd distinct eligible contextId', () => {
    const d1 = addCalendarDays(D0, 1);
    const d4 = addCalendarDays(d1, 3);
    const d11 = addCalendarDays(d4, 7);
    const d25 = addCalendarDays(d11, 14);
    const d55 = addCalendarDays(d25, 30);

    let mastery: MasteryRecord | undefined;
    for (const [idx, day] of [D0, d1, d4, d11, d25].entries()) {
      const res = applyAttemptToMastery(
        mastery,
        makeAttemptInput({ id: `single-ctx-${idx}`, localDay: day, contextId: 'M01' })
      );
      mastery = res.mastery;
    }

    expect(mastery?.stage).toBe(5);
    expect(mastery?.independentSuccessCount).toBe(5);
    expect(mastery?.eligibleContextIds).toEqual(['M01']);
    expect(mastery?.state).toBe('practicing');

    // Assisted or same-day attempt in a 2nd context updates lastContextId ONLY and must NOT consolidate
    const assistedCtx2 = applyAttemptToMastery(
      mastery,
      makeAttemptInput({
        id: 'assisted-ctx2',
        localDay: d55,
        contextId: 'M02',
        correct: true,
        assistance: 'hint',
        firstAttempt: true,
      })
    );
    expect(assistedCtx2.mastery.lastContextId).toBe('M02');
    expect(assistedCtx2.mastery.eligibleContextIds).toEqual(['M01']);
    expect(assistedCtx2.mastery.state).toBe('practicing');

    // Independent eligible success in M02 finally records 2nd distinct context -> consolidated
    const eligibleCtx2 = applyAttemptToMastery(
      assistedCtx2.mastery,
      makeAttemptInput({
        id: 'eligible-ctx2',
        localDay: d55,
        contextId: 'M02',
        correct: true,
        assistance: 'none',
        firstAttempt: true,
      })
    );
    expect(eligibleCtx2.mastery.eligibleContextIds).toEqual(['M01', 'M02']);
    expect(eligibleCtx2.mastery.state).toBe('consolidated');
  });

  it('never trusts lastContextId alone when eligibleContextIds has fewer than 2 entries', () => {
    const d11 = addCalendarDays(D0, 11);
    const d25 = addCalendarDays(d11, 14);
    const d26 = addCalendarDays(d25, 1);

    // Record already has lastContextId='M99' different from eligibleContextIds=['M01']
    const suspicious = makeMasteryRecord({
      stage: 4,
      dueDay: d26,
      independentSuccessCount: 4,
      lastEvidenceDay: d11,
      lastContextId: 'M99',
      eligibleContextIds: ['M01'],
      state: 'practicing',
    });

    // Not due yet on d25 -> even with another contextId, stays practicing and does not consolidate
    const notDueAttempt = applyAttemptToMastery(
      suspicious,
      makeAttemptInput({ id: 'not-due-m99', localDay: d25, contextId: 'M99' })
    );
    expect(notDueAttempt.promoted).toBe(false);
    expect(notDueAttempt.mastery.lastContextId).toBe('M99');
    expect(notDueAttempt.mastery.eligibleContextIds).toEqual(['M01']);
    expect(notDueAttempt.mastery.state).toBe('practicing');
  });
});

describe('T-LE05: DST transitions, timezone boundaries, clock regression, due ordering, <= 8 cap, variety & context preference', () => {
  it('handles America/New_York spring forward (2026-03-08) and fall back (2026-11-01) DST transitions accurately', () => {
    // Spring forward 2026-03-08: 02:00 EST -> 03:00 EDT (EST is UTC-5, EDT is UTC-4)
    expect(toLocalCalendarDay('2026-03-08T04:59:59.000Z', 'America/New_York')).toBe('2026-03-07');
    expect(toLocalCalendarDay('2026-03-08T05:00:00.000Z', 'America/New_York')).toBe('2026-03-08');
    expect(toLocalCalendarDay('2026-03-09T03:59:59.000Z', 'America/New_York')).toBe('2026-03-08');
    expect(toLocalCalendarDay('2026-03-09T04:00:00.000Z', 'America/New_York')).toBe('2026-03-09');
    expect(addCalendarDays('2026-03-08', 1)).toBe('2026-03-09');
    expect(addCalendarDays('2026-03-08', 3)).toBe('2026-03-11');

    // Fall back 2026-11-01: 02:00 EDT -> 01:00 EST (EDT is UTC-4, EST is UTC-5)
    expect(toLocalCalendarDay('2026-11-01T03:59:59.000Z', 'America/New_York')).toBe('2026-10-31');
    expect(toLocalCalendarDay('2026-11-01T04:00:00.000Z', 'America/New_York')).toBe('2026-11-01');
    expect(toLocalCalendarDay('2026-11-02T04:59:59.000Z', 'America/New_York')).toBe('2026-11-01');
    expect(toLocalCalendarDay('2026-11-02T05:00:00.000Z', 'America/New_York')).toBe('2026-11-02');
    expect(addCalendarDays('2026-11-01', 1)).toBe('2026-11-02');
    expect(addCalendarDays('2026-11-01', 7)).toBe('2026-11-08');
  });

  it('distinguishes midnight boundary between America/Sao_Paulo (UTC-3) and UTC', () => {
    const beforeSaoPauloMidnight = '2026-12-15T02:59:59.999Z';
    const atSaoPauloMidnight = '2026-12-15T03:00:00.000Z';

    expect(toLocalCalendarDay(beforeSaoPauloMidnight, 'UTC')).toBe('2026-12-15');
    expect(toLocalCalendarDay(beforeSaoPauloMidnight, 'America/Sao_Paulo')).toBe('2026-12-14');
    expect(toLocalCalendarDay(atSaoPauloMidnight, 'America/Sao_Paulo')).toBe('2026-12-15');

    const fixed = createFixedClock(beforeSaoPauloMidnight, 'America/Sao_Paulo');
    expect(toLocalCalendarDay(fixed.nowIso(), fixed.timezone)).toBe('2026-12-14');

    const sysClock = createSystemClock('America/Sao_Paulo');
    expect(sysClock.timezone).toBe('America/Sao_Paulo');
    expect(() => parseCalendarDay('2026-3-1')).toThrow();
    expect(compareCalendarDays('2026-03-08', '2026-03-09')).toBe(-1);
    expect(compareCalendarDays('2026-03-08', '2026-03-08')).toBe(0);
    expect(compareCalendarDays('2026-03-10', '2026-03-09')).toBe(1);
  });

  it('detects regressive clock, never promotes, preserves effectiveDay and consolidated status', () => {
    const current = makeMasteryRecord({
      stage: 4,
      dueDay: '2026-03-20',
      independentSuccessCount: 4,
      lastEvidenceDay: '2026-03-10',
      eligibleContextIds: ['M01', 'M02'],
      state: 'consolidated',
    });

    const regressive = applyAttemptToMastery(
      current,
      makeAttemptInput({
        id: 'reg-1',
        localDay: '2026-03-05',
        contextId: 'M03',
        correct: true,
        assistance: 'none',
        firstAttempt: true,
      }),
      '2026-03-15'
    );

    expect(regressive.clockRegressionDetected).toBe(true);
    expect(regressive.promoted).toBe(false);
    expect(regressive.demoted).toBe(false);
    expect(regressive.effectiveDay).toBe('2026-03-15');
    expect(regressive.mastery.stage).toBe(4);
    expect(regressive.mastery.dueDay).toBe('2026-03-20');
    expect(regressive.mastery.independentSuccessCount).toBe(4);
    expect(regressive.mastery.lastEvidenceDay).toBe('2026-03-10');
    expect(regressive.mastery.eligibleContextIds).toEqual(['M01', 'M02']);
    expect(regressive.mastery.state).toBe('consolidated');
  });

  it('orders due reviews deterministically, enforces <= 8 cap, avoids consecutive duplicate wordId, and prefers distinct context', () => {
    const today = '2026-03-10';
    const records: MasteryRecord[] = [
      // Not due (excluded)
      makeMasteryRecord({ wordId: 'W099', skill: 'listening', stage: 1, dueDay: '2026-03-11' }),
      // Earlier dueDay but higher stage
      makeMasteryRecord({ wordId: 'W005', skill: 'reading', stage: 2, dueDay: '2026-03-08', lastContextId: 'M01' }),
      // Same dueDay=2026-03-09, stage=1: two skills for W001 plus W002 so W002 interleaves between W001 skills
      makeMasteryRecord({ wordId: 'W001', skill: 'listening', stage: 1, dueDay: '2026-03-09', lastContextId: 'M01' }),
      makeMasteryRecord({ wordId: 'W001', skill: 'reading', stage: 1, dueDay: '2026-03-09', lastContextId: 'M01' }),
      makeMasteryRecord({ wordId: 'W002', skill: 'listening', stage: 1, dueDay: '2026-03-09', lastContextId: 'M02' }),
      // Stage 2 on 2026-03-09
      makeMasteryRecord({ wordId: 'W003', skill: 'recall', stage: 2, dueDay: '2026-03-09', lastContextId: 'M01' }),
      // Today due items to exceed 8 total
      makeMasteryRecord({ wordId: 'W010', skill: 'listening', stage: 1, dueDay: today }),
      makeMasteryRecord({ wordId: 'W011', skill: 'listening', stage: 1, dueDay: today }),
      makeMasteryRecord({ wordId: 'W012', skill: 'listening', stage: 1, dueDay: today }),
      makeMasteryRecord({ wordId: 'W013', skill: 'listening', stage: 1, dueDay: today }),
      makeMasteryRecord({ wordId: 'W014', skill: 'listening', stage: 1, dueDay: today }),
      makeMasteryRecord({ wordId: 'W015', skill: 'listening', stage: 1, dueDay: today }),
    ];

    const availableContexts = new Map<string, readonly string[]>([
      ['W001', ['M01', 'M04']],
      ['W002', ['M02']],
      ['W005', ['M03', 'M01']],
    ]);

    // Even requesting maxItems=20 enforces <= 8 cap
    const due = selectDueReviews(records, today, 20, availableContexts);
    expect(due).toHaveLength(MAX_REVIEW_ITEMS_PER_SESSION);
    expect(MAX_REVIEW_ITEMS_PER_SESSION).toBe(8);

    // Primary order: 2026-03-08 (W005), then 2026-03-09 stage 1 avoiding consecutive W001 (W001/listening, W002/listening, W001/reading),
    // then 2026-03-09 stage 2 (W003/recall), then 2026-03-10 (W010, W011, W012)
    expect(due.map((d) => `${d.dueDay}:${d.stage}:${d.wordId}:${d.skill}`)).toEqual([
      '2026-03-08:2:W005:reading',
      '2026-03-09:1:W001:listening',
      '2026-03-09:1:W002:listening',
      '2026-03-09:1:W001:reading',
      '2026-03-09:2:W003:recall',
      '2026-03-10:1:W010:listening',
      '2026-03-10:1:W011:listening',
      '2026-03-10:1:W012:listening',
    ]);

    // Distinct preferredContextId chosen when available; falls back to contexts[0] when only one exists
    expect(due[0].preferredContextId).toBe('M03'); // W005 had lastContextId 'M01'
    expect(due[1].preferredContextId).toBe('M04'); // W001 had lastContextId 'M01'
    expect(due[2].preferredContextId).toBe('M02'); // W002 only has ['M02']
    expect(due[4].preferredContextId).toBeUndefined(); // W003 has no entry in map
  });
});

describe('T-LE06: Deterministic replay and duplicate attempt idempotency', () => {
  it('produces identical mastery states regardless of input order and ignores duplicate attempt IDs', () => {
    const d1 = addCalendarDays(D0, 1);
    const d4 = addCalendarDays(d1, 3);
    const d11 = addCalendarDays(d4, 7);

    const makePersisted = (
      id: string,
      wordId: string,
      skill: SkillKind,
      localDay: string,
      occurredAt: string,
      contextId: string,
      correct = true
    ): AttemptRecord & { contextId?: string } => ({
      id,
      profileId: PROFILE_ID,
      runId: `run-${contextId}`,
      sessionId: 'sess-1',
      itemId: `item-${id}`,
      wordId,
      skill,
      selectedOptionId: correct ? 'ok' : 'wrong',
      correct,
      assistance: 'none',
      firstAttempt: true,
      occurredAt,
      localDay,
      activeMs: 400,
      engineVersion: ENGINE_VERSION,
      contextId,
    });

    const a1 = makePersisted('att-01', 'W001', 'listening', D0, `${D0}T10:00:00.000Z`, 'M01');
    const a2 = makePersisted('att-02', 'W001', 'listening', d1, `${d1}T10:00:00.000Z`, 'M01');
    const a3 = makePersisted('att-03', 'W001', 'listening', d4, `${d4}T10:00:00.000Z`, 'M02');
    const a4 = makePersisted('att-04', 'W001', 'listening', d11, `${d11}T10:00:00.000Z`, 'M02');
    // Regressive attempt occurring later in wall-clock time with an earlier localDay
    const a5Reg = makePersisted('att-05', 'W002', 'reading', d4, `${d11}T11:00:00.000Z`, 'M02');

    const canonical = replayMasteryFromAttempts([a1, a2, a3, a4, a5Reg]);
    const reversed = replayMasteryFromAttempts([a5Reg, a4, a3, a2, a1]);
    // Exact duplicate attempt IDs in arbitrary order produce identical state
    const withExactDuplicates = replayMasteryFromAttempts([a3, a1, a5Reg, a2, a4, a2, a5Reg, a1]);
    // Subsequent duplicate attempt ID with altered payload is ignored without mutating domain state
    const duplicateA2Mutated = { ...a2, correct: false, localDay: '2099-01-01' };
    const withIgnoredDuplicate = replayMasteryFromAttempts([a1, a2, a3, duplicateA2Mutated, a4, a5Reg]);

    expect(canonical.clockRegressions).toBe(1);
    expect(reversed.clockRegressions).toBe(1);
    expect(withExactDuplicates.clockRegressions).toBe(1);
    expect(withIgnoredDuplicate.clockRegressions).toBe(1);

    expect(Array.from(reversed.masteryMap.entries())).toEqual(Array.from(canonical.masteryMap.entries()));
    expect(Array.from(withExactDuplicates.masteryMap.entries())).toEqual(Array.from(canonical.masteryMap.entries()));
    expect(Array.from(withIgnoredDuplicate.masteryMap.entries())).toEqual(Array.from(canonical.masteryMap.entries()));

    const w1 = canonical.masteryMap.get(`${PROFILE_ID}:W001:listening`);
    expect(w1?.stage).toBe(4);
    expect(w1?.state).toBe('consolidated');
    expect(w1?.eligibleContextIds).toEqual(['M01', 'M02']);

    const w2 = canonical.masteryMap.get(`${PROFILE_ID}:W002:reading`);
    expect(w2?.stage).toBe(0); // regressive clock prevented promotion
  });
});

describe('AppIdbRepository integration with fake-indexeddb: commitAttemptAtomic & listDue', () => {
  it('updates mastery atomically during commitAttemptAtomic and returns sorted due reviews capped at 8 from listDue', async () => {
    const repo = createRepo('atomic-due');
    await seedRepoProfile(repo);

    const run1 = await repo.startRun({
      id: 'run-m01',
      profileId: PROFILE_ID,
      missionId: 'M01',
      packVersion: '1.0.0',
      sessionId: 'sess-le-1',
      seed: 42,
      nowIso: '2026-03-01T12:00:00.000Z',
    });

    // Commit 10 distinct words on D0 (all become stage 1, due D1 = 2026-03-02)
    for (let i = 1; i <= 10; i += 1) {
      const wordId = `W${String(i).padStart(3, '0')}`;
      const outcome = await repo.commitAttemptAtomic({
        runId: run1.id,
        itemId: `item-${i}`,
        wordId,
        skill: 'listening',
        contextId: 'M01',
        ordinal: i,
        selectedOptionId: 'opt-ok',
        correct: true,
        assistance: 'none',
        firstAttempt: true,
        activeMs: 600,
        localDay: D0,
        nowIso: `2026-03-01T12:00:0${i - 1}.000Z`,
        totalSteps: 10,
      });
      expect(outcome.status).toBe('committed');
    }

    // Idempotent retry on ordinal 1 must not mutate mastery or fail
    const retryOutcome = await repo.commitAttemptAtomic({
      runId: run1.id,
      itemId: 'item-1',
      wordId: 'W001',
      skill: 'listening',
      contextId: 'M01',
      ordinal: 1,
      selectedOptionId: 'opt-ok',
      correct: true,
      assistance: 'none',
      firstAttempt: true,
      activeMs: 600,
      localDay: D0,
      nowIso: '2026-03-01T12:00:00.000Z',
      totalSteps: 10,
    });
    expect(retryOutcome.status).toBe('idempotent');

    // On D0 nothing is due yet (all dueDay = 2026-03-02)
    const dueOnD0 = await repo.listDue(PROFILE_ID, D0);
    expect(dueOnD0).toEqual([]);

    // On D1 (2026-03-02), 10 items are due, capped at 8 and lexically sorted W001..W008
    const d1 = addCalendarDays(D0, 1);
    const availableContexts = new Map<string, readonly string[]>([
      ['W001', ['M01', 'M02']],
      ['W002', ['M01', 'M03']],
    ]);
    const dueOnD1 = await repo.listDue(PROFILE_ID, d1, 12, availableContexts);
    expect(dueOnD1).toHaveLength(8);
    expect(dueOnD1.map((d) => d.wordId)).toEqual([
      'W001',
      'W002',
      'W003',
      'W004',
      'W005',
      'W006',
      'W007',
      'W008',
    ]);
    expect(dueOnD1[0].stage).toBe(1);
    expect(dueOnD1[0].dueDay).toBe(d1);
    expect(dueOnD1[0].preferredContextId).toBe('M02');
    expect(dueOnD1[1].preferredContextId).toBe('M03');

    // Verify atomic mastery snapshot persisted alongside attempts
    const snapshot = await repo.readExportSnapshot();
    expect(snapshot?.mastery).toHaveLength(10);
    expect(snapshot?.attempts).toHaveLength(10);
    expect(snapshot?.mastery.every((m) => m.stage === 1 && m.dueDay === d1)).toBe(true);

    // Start second run on D1 in context M02 and fail W001 -> demotes W001 to stage 0 due 2026-03-03
    const run2 = await repo.startRun({
      id: 'run-m02',
      profileId: PROFILE_ID,
      missionId: 'M02',
      packVersion: '1.0.0',
      sessionId: 'sess-le-1',
      seed: 43,
      nowIso: '2026-03-02T12:00:00.000Z',
    });
    const failOutcome = await repo.commitAttemptAtomic({
      runId: run2.id,
      itemId: 'item-fail',
      wordId: 'W001',
      skill: 'listening',
      contextId: 'M02',
      ordinal: 1,
      selectedOptionId: 'opt-wrong',
      correct: false,
      assistance: 'none',
      firstAttempt: true,
      activeMs: 500,
      localDay: d1,
      nowIso: '2026-03-02T12:01:00.000Z',
      totalSteps: 2,
    });
    expect(failOutcome.status).toBe('committed');

    // W001 is now stage 0 due 2026-03-03 (not due on 2026-03-02, prioritized first on 2026-03-03 by stage 0 < stage 1)
    const d2 = addCalendarDays(d1, 1);
    const dueOnD2 = await repo.listDue(PROFILE_ID, d2);
    expect(dueOnD2).toHaveLength(8);
    expect(dueOnD2[0].wordId).toBe('W002'); // stage 1 due 2026-03-02 comes before dueDay 2026-03-03
    expect(dueOnD2.some((d) => d.wordId === 'W001')).toBe(false);
  });
});
