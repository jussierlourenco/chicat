import type { LearnerLevel, SkillKind } from '@/domain/types';

export interface MissionOption {
  id: string;
  labelEn: string;
  labelPt: string;
  hotspotTarget?: 'water-bowl' | 'kitten' | 'table';
}

export interface MissionStepDef {
  id: string;
  stepNumber: number;
  wordId: string;
  skill: SkillKind;
  contextId: string;
  instructionEn: string;
  instructionPt: string;
  hintEn: string;
  hintPt: string;
  audioRelPath: string;
  correctOptionId: string;
  options: readonly MissionOption[];
}

export interface MissionDef {
  id: string;
  titleEn: string;
  titlePt: string;
  sceneId: 'S03';
  mechanic: 'G03';
  rewardId: string;
  rewardLabelPt: string;
  steps: readonly MissionStepDef[];
}

export const M09_MISSION: MissionDef = {
  id: 'M09',
  titleEn: 'Water for the kitten',
  titlePt: 'Água para a gatinha',
  sceneId: 'S03',
  mechanic: 'G03',
  rewardId: 'sticker-M09',
  rewardLabelPt: 'Figurinha: Tigela de água na cozinha',
  steps: [
    {
      id: 'm09-step-1',
      stepNumber: 1,
      wordId: 'W021',
      skill: 'listening',
      contextId: 'm09-kitchen-water',
      instructionEn: 'Give the kitten some water.',
      instructionPt: 'Dê um pouco de água para a gatinha.',
      hintEn: 'Look for the water (kittens drink water!).',
      hintPt: 'Procure water (água — gatinhos bebem água!).',
      audioRelPath: 'audio/voice-water.mp3',
      correctOptionId: 'water',
      options: [
        { id: 'water', labelEn: 'water', labelPt: 'água', hotspotTarget: 'water-bowl' },
        { id: 'milk', labelEn: 'milk', labelPt: 'leite' },
        { id: 'juice', labelEn: 'juice', labelPt: 'suco' },
        { id: 'bread', labelEn: 'bread', labelPt: 'pão' },
      ],
    },
    {
      id: 'm09-step-2',
      stepNumber: 2,
      wordId: 'W022',
      skill: 'listening',
      contextId: 'm09-kitchen-bowl',
      instructionEn: 'Find the bowl.',
      instructionPt: 'Encontre a tigela.',
      hintEn: 'The bowl holds the water.',
      hintPt: 'A tigela (bowl) guarda a água.',
      audioRelPath: 'audio/voice-bowl.mp3',
      correctOptionId: 'bowl',
      options: [
        { id: 'bowl', labelEn: 'bowl', labelPt: 'tigela', hotspotTarget: 'water-bowl' },
        { id: 'cup', labelEn: 'cup', labelPt: 'xícara' },
        { id: 'spoon', labelEn: 'spoon', labelPt: 'colher' },
        { id: 'apple', labelEn: 'apple', labelPt: 'maçã' },
      ],
    },
    {
      id: 'm09-step-3',
      stepNumber: 3,
      wordId: 'W023',
      skill: 'recall',
      contextId: 'm09-kitchen-table',
      instructionEn: 'Put the bowl on the table.',
      instructionPt: 'Coloque a tigela na mesa.',
      hintEn: 'Tap table to place the bowl.',
      hintPt: 'Toque em table (mesa) para colocar a tigela.',
      audioRelPath: 'audio/voice-table.mp3',
      correctOptionId: 'table',
      options: [
        { id: 'table', labelEn: 'table', labelPt: 'mesa', hotspotTarget: 'table' },
        { id: 'chair', labelEn: 'chair', labelPt: 'cadeira' },
        { id: 'sofa', labelEn: 'sofa', labelPt: 'sofá' },
        { id: 'door', labelEn: 'door', labelPt: 'porta' },
      ],
    },
  ],
};

/**
 * Select deterministic option subset of size 2..4 always containing the correct option.
 */
export function selectOptionsForCount(
  step: MissionStepDef,
  optionCount: 2 | 3 | 4
): readonly MissionOption[] {
  const correct = step.options.find((o) => o.id === step.correctOptionId);
  const distractors = step.options.filter((o) => o.id !== step.correctOptionId);
  const sliced = distractors.slice(0, Math.max(1, optionCount - 1));
  return correct ? [correct, ...sliced] : step.options.slice(0, optionCount);
}

export function getLevelOptionCount(level: LearnerLevel): 2 | 3 | 4 {
  if (level === 'intro') return 2;
  if (level === 'basic') return 3;
  return 4;
}
