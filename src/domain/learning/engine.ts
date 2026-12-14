import type { AttemptRecord, MasteryRecord, SkillKind } from '@/domain/types';
import { addCalendarDays, compareCalendarDays } from './clock';

export const STAGE_INTERVAL_DAYS = [0, 1, 3, 7, 14, 30] as const;
export const MAX_REVIEW_ITEMS_PER_SESSION = 8;

export interface LearningAttemptInput {
  id: string;
  profileId: string;
  wordId: string;
  skill: SkillKind;
  contextId: string;
  correct: boolean;
  assistance: 'none' | 'hint' | 'reveal';
  firstAttempt: boolean;
  localDay: string;
  occurredAt: string;
}

export interface LearningTransitionResult {
  mastery: MasteryRecord;
  clockRegressionDetected: boolean;
  promoted: boolean;
  demoted: boolean;
  effectiveDay: string;
}

export interface DueReviewCandidate {
  profileId: string;
  wordId: string;
  skill: SkillKind;
  stage: number;
  dueDay: string;
  lastContextId?: string;
  preferredContextId?: string;
}

export interface SessionPlan {
  maxNewWords: number;
  maxReviewItems: number;
  breakSuggestionMinutes: number;
  proposedEndMinutes: number;
  blocks: readonly ('welcome' | 'review' | 'adventure' | 'closing')[];
}

export function isEligibleIndependentSuccess(input: Pick<LearningAttemptInput, 'firstAttempt' | 'assistance' | 'correct'>): boolean {
  return input.firstAttempt && input.assistance === 'none' && input.correct;
}

export function isEligibleIndependentFailure(input: Pick<LearningAttemptInput, 'firstAttempt' | 'assistance' | 'correct'>): boolean {
  return input.firstAttempt && input.assistance === 'none' && !input.correct;
}

function shouldConsolidate(
  stage: number,
  independentSuccessCount: number,
  eligibleContextIds: readonly string[]
): boolean {
  return stage >= 4 && independentSuccessCount >= 4 && eligibleContextIds.length >= 2;
}

export function applyAttemptToMastery(
  current: MasteryRecord | undefined,
  input: LearningAttemptInput,
  lastEffectiveDay?: string
): LearningTransitionResult {
  const effectiveBaseline = lastEffectiveDay ?? current?.lastEvidenceDay ?? input.localDay;
  const isRegressiveClock = compareCalendarDays(input.localDay, effectiveBaseline) < 0;

  // Initialize record on first presentation
  const base: MasteryRecord = current
    ? {
        ...current,
        eligibleContextIds: [...(current.eligibleContextIds ?? [])],
      }
    : {
        profileId: input.profileId,
        wordId: input.wordId,
        skill: input.skill,
        stage: 0,
        dueDay: input.localDay,
        independentSuccessCount: 0,
        lastContextId: input.contextId,
        eligibleContextIds: [],
        lastAttemptAt: input.occurredAt,
        state: 'presented',
      };

  if (isRegressiveClock) {
    // Regressive clock: never promote; keep last effective day and register practice only
    return {
      mastery: {
        ...base,
        lastContextId: input.contextId,
        lastAttemptAt: input.occurredAt,
        state: base.state === 'consolidated' ? 'consolidated' : 'practicing',
      },
      clockRegressionDetected: true,
      promoted: false,
      demoted: false,
      effectiveDay: effectiveBaseline,
    };
  }

  const today = input.localDay;
  const isDue = compareCalendarDays(base.dueDay, today) <= 0;
  const sameEvidenceDay = base.lastEvidenceDay === today;
  const contexts = new Set(base.eligibleContextIds ?? []);

  // Independent first-attempt success with no hint
  if (isEligibleIndependentSuccess(input)) {
    if (isDue && !sameEvidenceDay) {
      const nextStage = Math.min(5, base.stage + 1);
      const nextCount = base.independentSuccessCount + 1;
      contexts.add(input.contextId);
      const nextContexts = Array.from(contexts).sort();
      const nextDue = addCalendarDays(today, STAGE_INTERVAL_DAYS[nextStage]);
      const consolidated = shouldConsolidate(nextStage, nextCount, nextContexts);

      return {
        mastery: {
          ...base,
          stage: nextStage,
          dueDay: nextDue,
          independentSuccessCount: nextCount,
          lastEvidenceDay: today,
          lastContextId: input.contextId,
          eligibleContextIds: nextContexts,
          lastAttemptAt: input.occurredAt,
          state: consolidated ? 'consolidated' : 'practicing',
        },
        clockRegressionDetected: false,
        promoted: nextStage > base.stage,
        demoted: false,
        effectiveDay: today,
      };
    }

    // Same day or before dueDay: record practice (track context if distinct, do not promote or postpone)
    return {
      mastery: {
        ...base,
        lastContextId: input.contextId,
        lastAttemptAt: input.occurredAt,
        state: base.state === 'consolidated' ? 'consolidated' : 'practicing',
      },
      clockRegressionDetected: false,
      promoted: false,
      demoted: false,
      effectiveDay: today,
    };
  }

  // Independent first-attempt error on due item
  if (isEligibleIndependentFailure(input) && isDue && !sameEvidenceDay) {
    const nextStage = Math.max(0, base.stage - 1);
    const nextDue = addCalendarDays(today, 1);
    const demoted = nextStage < base.stage;
    const stillConsolidated =
      !demoted && shouldConsolidate(nextStage, base.independentSuccessCount, base.eligibleContextIds ?? []);

    return {
      mastery: {
        ...base,
        stage: nextStage,
        dueDay: nextDue,
        lastEvidenceDay: today,
        lastContextId: input.contextId,
        lastAttemptAt: input.occurredAt,
        state: stillConsolidated ? 'consolidated' : 'practicing',
      },
      clockRegressionDetected: false,
      promoted: false,
      demoted,
      effectiveDay: today,
    };
  }

  // Assisted attempt, early error, or replay: practice only, preserve stage & dueDay
  return {
    mastery: {
      ...base,
      lastContextId: input.contextId,
      lastAttemptAt: input.occurredAt,
      state: base.state === 'consolidated' ? 'consolidated' : 'practicing',
    },
    clockRegressionDetected: false,
    promoted: false,
    demoted: false,
    effectiveDay: today,
  };
}

/**
 * Deterministic replay from persisted attempts (T-LE06).
 * Deduplicates by attempt id and orders deterministically by (occurredAt, id).
 */
export function replayMasteryFromAttempts(
  attempts: readonly (AttemptRecord & { contextId?: string })[]
): {
  masteryMap: Map<string, MasteryRecord>;
  clockRegressions: number;
} {
  const deduped = new Map<string, AttemptRecord & { contextId?: string }>();
  for (const attempt of attempts) {
    if (!deduped.has(attempt.id)) {
      deduped.set(attempt.id, attempt);
    }
  }

  const ordered = Array.from(deduped.values()).sort((a, b) => {
    if (a.occurredAt !== b.occurredAt) return a.occurredAt < b.occurredAt ? -1 : 1;
    return a.id < b.id ? -1 : a.id > b.id ? 1 : 0;
  });

  const masteryMap = new Map<string, MasteryRecord>();
  let lastEffectiveDay: string | undefined;
  let clockRegressions = 0;

  for (const att of ordered) {
    const key = `${att.profileId}:${att.wordId}:${att.skill}`;
    const res = applyAttemptToMastery(
      masteryMap.get(key),
      {
        id: att.id,
        profileId: att.profileId,
        wordId: att.wordId,
        skill: att.skill,
        contextId: att.contextId ?? att.runId,
        correct: att.correct,
        assistance: att.assistance,
        firstAttempt: att.firstAttempt,
        localDay: att.localDay,
        occurredAt: att.occurredAt,
      },
      lastEffectiveDay
    );
    masteryMap.set(key, res.mastery);
    lastEffectiveDay = res.effectiveDay;
    if (res.clockRegressionDetected) {
      clockRegressions += 1;
    }
  }

  return { masteryMap, clockRegressions };
}

/**
 * Deterministic review selector (dueDay <= today), capped at 8 items,
 * prioritizing dueDay ASC, stage ASC, wordId/skill lexical ASC,
 * avoiding consecutive identical words when possible without breaking primary order.
 */
export function selectDueReviews(
  records: readonly MasteryRecord[],
  today: string,
  maxItems = MAX_REVIEW_ITEMS_PER_SESSION,
  availableContextsByWord?: ReadonlyMap<string, readonly string[]>
): DueReviewCandidate[] {
  const cap = Math.max(0, Math.min(MAX_REVIEW_ITEMS_PER_SESSION, maxItems));
  if (cap === 0) return [];

  const due = records
    .filter((r) => compareCalendarDays(r.dueDay, today) <= 0)
    .sort((a, b) => {
      if (a.dueDay !== b.dueDay) return a.dueDay < b.dueDay ? -1 : 1;
      if (a.stage !== b.stage) return a.stage - b.stage;
      if (a.wordId !== b.wordId) return a.wordId < b.wordId ? -1 : 1;
      return a.skill < b.skill ? -1 : a.skill > b.skill ? 1 : 0;
    });

  const selected: MasteryRecord[] = [];
  const remaining = [...due];

  while (selected.length < cap && remaining.length > 0) {
    const prevWordId = selected.length > 0 ? selected[selected.length - 1].wordId : null;
    const head = remaining[0];

    let pickIdx = 0;
    if (prevWordId && head.wordId === prevWordId) {
      const altIdx = remaining.findIndex(
        (cand) =>
          cand.wordId !== prevWordId &&
          cand.dueDay === head.dueDay &&
          cand.stage === head.stage
      );
      if (altIdx !== -1) {
        pickIdx = altIdx;
      }
    }

    const [picked] = remaining.splice(pickIdx, 1);
    selected.push(picked);
  }

  return selected.map((r) => {
    const contexts = availableContextsByWord?.get(r.wordId) ?? [];
    const distinctContext = contexts.find((ctx) => ctx !== r.lastContextId);
    return {
      profileId: r.profileId,
      wordId: r.wordId,
      skill: r.skill,
      stage: r.stage,
      dueDay: r.dueDay,
      lastContextId: r.lastContextId,
      preferredContextId: distinctContext ?? contexts[0],
    };
  });
}

export function buildSessionPlan(sessionMinutes: number, dueCount: number): SessionPlan {
  const clampedMinutes = Math.max(5, Math.min(30, Math.round(sessionMinutes)));
  const breakSuggestionMinutes = Math.max(5, clampedMinutes - 5);
  return {
    maxNewWords: 5,
    maxReviewItems: Math.min(MAX_REVIEW_ITEMS_PER_SESSION, Math.max(0, dueCount)),
    breakSuggestionMinutes,
    proposedEndMinutes: clampedMinutes,
    blocks: ['welcome', 'review', 'adventure', 'closing'],
  };
}
