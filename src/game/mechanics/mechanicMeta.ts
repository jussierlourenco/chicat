export type MechanicKey = 'G01' | 'G02' | 'G03' | 'G04' | 'G05';

export interface MechanicBehavior {
  id: MechanicKey;
  titlePt: string;
  promptHintPt: string;
  usesSequenceBlocks: boolean;
  usesStoryCard: boolean;
  usesSceneHotspots: boolean;
}

const MECHANICS: Record<MechanicKey, MechanicBehavior> = {
  G01: {
    id: 'G01',
    titlePt: 'Ouvir e Tocar',
    promptHintPt: 'Ouça com atenção e toque na palavra certa.',
    usesSequenceBlocks: false,
    usesStoryCard: false,
    usesSceneHotspots: false,
  },
  G02: {
    id: 'G02',
    titlePt: 'Encontrar na Cena',
    promptHintPt: 'Procure o objeto na cena ou escolha abaixo.',
    usesSequenceBlocks: false,
    usesStoryCard: false,
    usesSceneHotspots: true,
  },
  G03: {
    id: 'G03',
    titlePt: 'Ajudar a Gatinha',
    promptHintPt: 'Escolha a ação para ajudar a gatinha.',
    usesSequenceBlocks: false,
    usesStoryCard: false,
    usesSceneHotspots: true,
  },
  G04: {
    id: 'G04',
    titlePt: 'Colocar em Ordem',
    promptHintPt: 'Toque nos blocos na ordem da frase (sem teclado).',
    usesSequenceBlocks: true,
    usesStoryCard: false,
    usesSceneHotspots: false,
  },
  G05: {
    id: 'G05',
    titlePt: 'Escolha da História',
    promptHintPt: 'Leia ou ouça o quadro da história e escolha.',
    usesSequenceBlocks: false,
    usesStoryCard: true,
    usesSceneHotspots: false,
  },
};

export function getMechanicBehavior(id: MechanicKey): MechanicBehavior {
  return MECHANICS[id];
}

export function buildShuffledTokenPool(expectedTokens: readonly string[], seedStep: number): string[] {
  if (expectedTokens.length <= 1) return [...expectedTokens];
  // Deterministic non-identity rotation so learner always orders actively
  const shift = (seedStep % (expectedTokens.length - 1)) + 1;
  return [...expectedTokens.slice(shift), ...expectedTokens.slice(0, shift)];
}

export function isOrderedSequenceCorrect(
  selectedTokens: readonly string[],
  expectedTokens: readonly string[]
): boolean {
  if (selectedTokens.length !== expectedTokens.length) return false;
  return expectedTokens.every((tok, idx) => selectedTokens[idx] === tok);
}
