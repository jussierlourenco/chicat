import { describe, expect, it } from 'vitest';
import {
  DEFAULT_DIAGNOSTIC_ITEMS,
  evaluateDiagnosticResults,
  resolveStepScaffolding,
  type DiagnosticResponse,
} from '@/domain/diagnostic/diagnostic';
import { MAX_REVIEW_ITEMS_PER_SESSION, buildSessionPlan } from '@/domain/learning/engine';

function buildResponses(correctCount: number, total = 10): DiagnosticResponse[] {
  return Array.from({ length: total }, (_, idx) => ({
    itemId: `diag-${String(idx + 1).padStart(2, '0')}`,
    independentCorrect: idx < correctCount,
  }));
}

describe('T-GAME02: Diagnostic evaluation, deduplication, and encouraging feedback', () => {
  it('classifies 0 and 3 independent correct responses as intro', () => {
    const eval0 = evaluateDiagnosticResults(buildResponses(0));
    expect(eval0.totalItems).toBe(10);
    expect(eval0.independentCorrectCount).toBe(0);
    expect(eval0.recommendedLevel).toBe('intro');

    const eval3 = evaluateDiagnosticResults(buildResponses(3));
    expect(eval3.totalItems).toBe(10);
    expect(eval3.independentCorrectCount).toBe(3);
    expect(eval3.recommendedLevel).toBe('intro');

    const evalEmpty = evaluateDiagnosticResults([]);
    expect(evalEmpty.totalItems).toBe(0);
    expect(evalEmpty.independentCorrectCount).toBe(0);
    expect(evalEmpty.recommendedLevel).toBe('intro');
  });

  it('classifies 4 and 7 independent correct responses as basic', () => {
    const eval4 = evaluateDiagnosticResults(buildResponses(4));
    expect(eval4.independentCorrectCount).toBe(4);
    expect(eval4.recommendedLevel).toBe('basic');

    const eval7 = evaluateDiagnosticResults(buildResponses(7));
    expect(eval7.independentCorrectCount).toBe(7);
    expect(eval7.recommendedLevel).toBe('basic');
  });

  it('classifies 8 and 10 independent correct responses as advanced', () => {
    const eval8 = evaluateDiagnosticResults(buildResponses(8));
    expect(eval8.independentCorrectCount).toBe(8);
    expect(eval8.recommendedLevel).toBe('advanced');

    const eval10 = evaluateDiagnosticResults(buildResponses(10));
    expect(eval10.independentCorrectCount).toBe(10);
    expect(eval10.recommendedLevel).toBe('advanced');
  });

  it('deduplicates repeated itemId entries keeping the first response only', () => {
    const responses: DiagnosticResponse[] = [
      { itemId: 'diag-01', independentCorrect: true },
      { itemId: 'diag-01', independentCorrect: true }, // duplicate true ignored
      { itemId: 'diag-02', independentCorrect: false },
      { itemId: 'diag-02', independentCorrect: true }, // later retry on same itemId ignored
      { itemId: 'diag-03', independentCorrect: true },
      { itemId: 'diag-04', independentCorrect: true },
      { itemId: 'diag-05', independentCorrect: true },
    ];

    const evaluation = evaluateDiagnosticResults(responses);
    expect(evaluation.totalItems).toBe(5);
    expect(evaluation.independentCorrectCount).toBe(4);
    expect(evaluation.recommendedLevel).toBe('basic');
  });

  it('uses zero negative or punitive labels across all score bands and validates default items', () => {
    const forbiddenNegativePattern =
      /\b(fail|failed|failure|wrong|bad|poor|weak|slow|zero|error|reprovad|fracass|ruim|errad|negativ|insuficiente)\b/i;

    for (const score of [0, 3, 4, 7, 8, 10]) {
      const evaluation = evaluateDiagnosticResults(buildResponses(score));
      expect(['intro', 'basic', 'advanced']).toContain(evaluation.recommendedLevel);
      expect(evaluation.summaryMessagePt).toContain(evaluation.recommendedLevel);
      expect(evaluation.summaryMessagePt).not.toMatch(forbiddenNegativePattern);
    }

    expect(DEFAULT_DIAGNOSTIC_ITEMS).toHaveLength(10);
    const ids = new Set(DEFAULT_DIAGNOSTIC_ITEMS.map((item) => item.id));
    expect(ids.size).toBe(10);
    for (const item of DEFAULT_DIAGNOSTIC_ITEMS) {
      expect(item.options).toContain(item.correctOption);
    }
  });
});

describe('T-GAME02 & BR-003: resolveStepScaffolding progressive support', () => {
  it('configures initial step options and demonstration by learner level', () => {
    const intro0 = resolveStepScaffolding('intro', 0);
    expect(intro0.optionCount).toBe(2);
    expect(intro0.showDemonstration).toBe(true);
    expect(intro0.highlightHint).toBe(false);
    expect(intro0.revealAnswer).toBe(false);
    expect(intro0.countsForMastery).toBe(true);

    const basic0 = resolveStepScaffolding('basic', 0);
    expect(basic0.optionCount).toBe(3);
    expect(basic0.showDemonstration).toBe(false);
    expect(basic0.highlightHint).toBe(false);
    expect(basic0.revealAnswer).toBe(false);
    expect(basic0.countsForMastery).toBe(true);

    const advanced0 = resolveStepScaffolding('advanced', 0);
    expect(advanced0.optionCount).toBe(4);
    expect(advanced0.showDemonstration).toBe(false);
    expect(advanced0.highlightHint).toBe(false);
    expect(advanced0.revealAnswer).toBe(false);
    expect(advanced0.countsForMastery).toBe(true);
  });

  it('on error 1 shows "Try again!" without mastery credit while keeping level option count', () => {
    for (const [level, expectedCount] of [
      ['intro', 2],
      ['basic', 3],
      ['advanced', 4],
    ] as const) {
      const s1 = resolveStepScaffolding(level, 1);
      expect(s1.feedbackEn).toBe('Try again!');
      expect(s1.optionCount).toBe(expectedCount);
      expect(s1.showDemonstration).toBe(level === 'intro');
      expect(s1.highlightHint).toBe(false);
      expect(s1.revealAnswer).toBe(false);
      expect(s1.countsForMastery).toBe(false);
    }
  });

  it('on error 2 highlights hint and reduces options to 2 across all levels', () => {
    for (const level of ['intro', 'basic', 'advanced'] as const) {
      const s2 = resolveStepScaffolding(level, 2);
      expect(s2.optionCount).toBe(2);
      expect(s2.highlightHint).toBe(true);
      expect(s2.showDemonstration).toBe(true);
      expect(s2.revealAnswer).toBe(false);
      expect(s2.countsForMastery).toBe(false);
    }
  });

  it('on error 3+ reveals the answer with countsForMastery=false so child advances safely', () => {
    for (const level of ['intro', 'basic', 'advanced'] as const) {
      for (const errors of [3, 4, 6]) {
        const s3 = resolveStepScaffolding(level, errors);
        expect(s3.optionCount).toBe(2);
        expect(s3.showDemonstration).toBe(true);
        expect(s3.highlightHint).toBe(true);
        expect(s3.revealAnswer).toBe(true);
        expect(s3.countsForMastery).toBe(false);
      }
    }
  });
});

describe('BR-002: buildSessionPlan pacing, caps, and break nudge', () => {
  it('enforces maxNewWords === 5, maxReviewItems <= 8, and break nudge at 15 min when sessionMinutes=20', () => {
    const plan20 = buildSessionPlan(20, 12);
    expect(plan20.maxNewWords).toBe(5);
    expect(plan20.maxReviewItems).toBeLessThanOrEqual(8);
    expect(plan20.maxReviewItems).toBe(MAX_REVIEW_ITEMS_PER_SESSION);
    expect(plan20.breakSuggestionMinutes).toBe(15);
    expect(plan20.proposedEndMinutes).toBe(20);
    expect(plan20.blocks).toEqual(['welcome', 'review', 'adventure', 'closing']);
  });

  it('caps review items to dueCount when below 8 and clamps sessionMinutes within [5, 30]', () => {
    const planLowDue = buildSessionPlan(15, 3);
    expect(planLowDue.maxNewWords).toBe(5);
    expect(planLowDue.maxReviewItems).toBe(3);
    expect(planLowDue.breakSuggestionMinutes).toBe(10);
    expect(planLowDue.proposedEndMinutes).toBe(15);

    const planZeroDue = buildSessionPlan(2, -4);
    expect(planZeroDue.maxNewWords).toBe(5);
    expect(planZeroDue.maxReviewItems).toBe(0);
    expect(planZeroDue.proposedEndMinutes).toBe(5);
    expect(planZeroDue.breakSuggestionMinutes).toBe(5);

    const planHighMinutes = buildSessionPlan(45, 8);
    expect(planHighMinutes.maxNewWords).toBe(5);
    expect(planHighMinutes.maxReviewItems).toBe(8);
    expect(planHighMinutes.proposedEndMinutes).toBe(30);
    expect(planHighMinutes.breakSuggestionMinutes).toBe(25);
  });
});
