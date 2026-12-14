import type {
  AttemptRecord,
  CompletionRecord,
  MasteryRecord,
  RewardRecord,
  SessionRecord,
  SkillKind,
} from '@/domain/types';

export interface SkillBreakdown {
  presented: number;
  practicing: number;
  consolidated: number;
}

export interface WordMasterySummary {
  wordId: string;
  listeningState: MasteryRecord['state'] | 'unseen';
  readingState: MasteryRecord['state'] | 'unseen';
  recallState: MasteryRecord['state'] | 'unseen';
  consolidatedGlobal: boolean;
  dueSoonestDay: string | null;
}

export interface ParentDashboardMetrics {
  hasData: boolean;
  totalCatalogWords: number;
  totalCatalogMissions: number;
  wordsPresented: number;
  wordsPracticing: number;
  wordsConsolidatedGlobal: number;
  readingConsolidated: number;
  dueReviewsCount: number;
  completedMissionsCount: number;
  earnedRewardsCount: number;
  totalAttempts: number;
  activeTimeMs: number;
  bySkill: Record<SkillKind, SkillBreakdown>;
  wordSummaries: WordMasterySummary[];
}

export function computeParentDashboardMetrics(params: {
  sessions: readonly SessionRecord[];
  attempts: readonly AttemptRecord[];
  mastery: readonly MasteryRecord[];
  completions: readonly CompletionRecord[];
  rewards: readonly RewardRecord[];
  today: string;
  totalCatalogWords?: number;
  totalCatalogMissions?: number;
}): ParentDashboardMetrics {
  const totalCatalogWords = params.totalCatalogWords ?? 50;
  const totalCatalogMissions = params.totalCatalogMissions ?? 20;

  // Active time sums sessions.activeMs ONLY (never re-summing attempts.activeMs per 05-DATA-SCHEMA.md)
  const activeTimeMs = params.sessions.reduce((acc, s) => acc + Math.max(0, s.activeMs), 0);

  const presentedWordIds = new Set<string>(params.attempts.map((a) => a.wordId));
  for (const m of params.mastery) {
    presentedWordIds.add(m.wordId);
  }

  const bySkill: Record<SkillKind, SkillBreakdown> = {
    listening: { presented: 0, practicing: 0, consolidated: 0 },
    reading: { presented: 0, practicing: 0, consolidated: 0 },
    recall: { presented: 0, practicing: 0, consolidated: 0 },
  };

  const wordSkillMap = new Map<
    string,
    {
      listening?: MasteryRecord;
      reading?: MasteryRecord;
      recall?: MasteryRecord;
    }
  >();

  let dueReviewsCount = 0;
  for (const m of params.mastery) {
    if (m.dueDay <= params.today) {
      dueReviewsCount += 1;
    }
    bySkill[m.skill][m.state] += 1;
    const entry = wordSkillMap.get(m.wordId) ?? {};
    entry[m.skill] = m;
    wordSkillMap.set(m.wordId, entry);
  }

  let wordsConsolidatedGlobal = 0;
  let readingConsolidated = 0;
  let wordsPracticing = 0;
  const wordSummaries: WordMasterySummary[] = [];

  for (const wordId of Array.from(presentedWordIds).sort()) {
    const entry = wordSkillMap.get(wordId);
    const lState = entry?.listening?.state ?? 'unseen';
    const rState = entry?.reading?.state ?? 'unseen';
    const rcState = entry?.recall?.state ?? 'unseen';

    // PEDAGOGY-CURRICULUM.md: global consolidated = listening AND recall consolidated; reading shown separately
    const consolidatedGlobal = lState === 'consolidated' && rcState === 'consolidated';
    if (consolidatedGlobal) {
      wordsConsolidatedGlobal += 1;
    } else if (lState !== 'unseen' || rState !== 'unseen' || rcState !== 'unseen') {
      wordsPracticing += 1;
    }
    if (rState === 'consolidated') {
      readingConsolidated += 1;
    }

    const dueDays = [entry?.listening?.dueDay, entry?.reading?.dueDay, entry?.recall?.dueDay].filter(
      (d): d is string => Boolean(d)
    );
    dueDays.sort();

    wordSummaries.push({
      wordId,
      listeningState: lState,
      readingState: rState,
      recallState: rcState,
      consolidatedGlobal,
      dueSoonestDay: dueDays[0] ?? null,
    });
  }

  return {
    hasData: params.attempts.length > 0 || params.completions.length > 0,
    totalCatalogWords,
    totalCatalogMissions,
    wordsPresented: presentedWordIds.size,
    wordsPracticing,
    wordsConsolidatedGlobal,
    readingConsolidated,
    dueReviewsCount,
    completedMissionsCount: params.completions.length,
    earnedRewardsCount: params.rewards.length,
    totalAttempts: params.attempts.length,
    activeTimeMs,
    bySkill,
    wordSummaries,
  };
}
