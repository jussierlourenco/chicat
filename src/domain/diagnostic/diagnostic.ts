import type { LearnerLevel, SkillKind } from '@/domain/types';

export interface DiagnosticItem {
  id: string;
  wordId: string;
  skill: SkillKind;
  promptEn: string;
  options: readonly string[];
  correctOption: string;
}

export interface DiagnosticResponse {
  itemId: string;
  independentCorrect: boolean;
}

export interface DiagnosticEvaluation {
  totalItems: number;
  independentCorrectCount: number;
  recommendedLevel: LearnerLevel;
  summaryMessagePt: string;
}

export interface StepScaffolding {
  optionCount: 2 | 3 | 4;
  showDemonstration: boolean;
  highlightHint: boolean;
  revealAnswer: boolean;
  countsForMastery: boolean;
  feedbackEn: string;
  feedbackPt: string;
}

export const DEFAULT_DIAGNOSTIC_ITEMS: readonly DiagnosticItem[] = [
  { id: 'diag-01', wordId: 'W004', skill: 'listening', promptEn: 'Touch the ball.', options: ['ball', 'bed', 'cup'], correctOption: 'ball' },
  { id: 'diag-02', wordId: 'W017', skill: 'listening', promptEn: 'Touch the cat.', options: ['cat', 'bird', 'tree'], correctOption: 'cat' },
  { id: 'diag-03', wordId: 'W021', skill: 'listening', promptEn: 'Find water.', options: ['water', 'milk', 'juice'], correctOption: 'water' },
  { id: 'diag-04', wordId: 'W024', skill: 'listening', promptEn: 'Touch the apple.', options: ['apple', 'banana', 'bread'], correctOption: 'apple' },
  { id: 'diag-05', wordId: 'W009', skill: 'reading', promptEn: 'Choose red.', options: ['red', 'blue', 'green'], correctOption: 'red' },
  { id: 'diag-06', wordId: 'W050', skill: 'reading', promptEn: 'Find the sun.', options: ['sun', 'flower', 'grass'], correctOption: 'sun' },
  { id: 'diag-07', wordId: 'W013', skill: 'reading', promptEn: 'Find the door.', options: ['door', 'window', 'chair'], correctOption: 'door' },
  { id: 'diag-08', wordId: 'W038', skill: 'recall', promptEn: 'Wash your hands.', options: ['hands', 'teeth', 'shoes'], correctOption: 'hands' },
  { id: 'diag-09', wordId: 'W048', skill: 'recall', promptEn: 'Make the kitten jump.', options: ['jump', 'run', 'open'], correctOption: 'jump' },
  { id: 'diag-10', wordId: 'W018', skill: 'recall', promptEn: 'Touch the small box.', options: ['small', 'big', 'clean'], correctOption: 'small' },
];

/**
 * Evaluate optional 10-item diagnostic (GAME-DESIGN.md & T-GAME02):
 * 0-3 -> intro, 4-7 -> basic, 8-10 -> advanced. Never negative labels.
 */
export function evaluateDiagnosticResults(responses: readonly DiagnosticResponse[]): DiagnosticEvaluation {
  const seen = new Set<string>();
  let correctCount = 0;

  for (const r of responses) {
    if (seen.has(r.itemId)) continue;
    seen.add(r.itemId);
    if (r.independentCorrect) {
      correctCount += 1;
    }
  }

  let recommendedLevel: LearnerLevel = 'intro';
  if (correctCount >= 8) {
    recommendedLevel = 'advanced';
  } else if (correctCount >= 4) {
    recommendedLevel = 'basic';
  }

  return {
    totalItems: seen.size,
    independentCorrectCount: correctCount,
    recommendedLevel,
    summaryMessagePt: `Vamos começar no modo ${recommendedLevel} para explorar no seu ritmo!`,
  };
}

/**
 * Resolve option count and scaffolding from level + consecutive error count in current step (T-GAME02, BR-003).
 * - Error 1: "Try again!" + replay cue
 * - Error 2: highlight hint + reduce choices
 * - Error 3+: demonstrate/reveal answer so child advances safely without false mastery
 */
export function resolveStepScaffolding(
  level: LearnerLevel,
  consecutiveErrors: number
): StepScaffolding {
  const baseCount: 2 | 3 | 4 = level === 'intro' ? 2 : level === 'basic' ? 3 : 4;

  if (consecutiveErrors <= 0) {
    return {
      optionCount: baseCount,
      showDemonstration: level === 'intro',
      highlightHint: false,
      revealAnswer: false,
      countsForMastery: true,
      feedbackEn: 'Listen and choose!',
      feedbackPt: 'Ouça e escolha!',
    };
  }

  if (consecutiveErrors === 1) {
    return {
      optionCount: baseCount,
      showDemonstration: level === 'intro',
      highlightHint: false,
      revealAnswer: false,
      countsForMastery: false,
      feedbackEn: 'Try again!',
      feedbackPt: 'Tente de novo! Você pode ouvir outra vez.',
    };
  }

  if (consecutiveErrors === 2) {
    return {
      optionCount: 2,
      showDemonstration: true,
      highlightHint: true,
      revealAnswer: false,
      countsForMastery: false,
      feedbackEn: 'Look at the clue!',
      feedbackPt: 'Olhe a pista destacada!',
    };
  }

  return {
    optionCount: 2,
    showDemonstration: true,
    highlightHint: true,
    revealAnswer: true,
    countsForMastery: false,
    feedbackEn: 'Let us do it together!',
    feedbackPt: 'Vamos fazer juntas! Toque na resposta destacada.',
  };
}
