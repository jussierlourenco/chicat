import type { LearnerLevel, SkillKind } from '@/domain/types';

export type SceneId = 'S01' | 'S02' | 'S03' | 'S04' | 'S05';
export type MechanicId = 'G01' | 'G02' | 'G03' | 'G04' | 'G05';

export interface WordEntry {
  id: string;
  lemma: string;
  glossPt: string;
  sceneId: SceneId;
  audioRelPath: string;
}

export interface SceneDef {
  id: SceneId;
  titleEn: string;
  titlePt: string;
  bgRelPath: string;
}

export interface MissionOption {
  id: string;
  labelEn: string;
  labelPt: string;
  hotspotTarget?: 'water-bowl' | 'kitten' | 'table' | 'window';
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
  orderedTokens?: readonly string[];
  storyCaptionEn?: string;
  options: readonly MissionOption[];
}

export interface MissionDef {
  id: string;
  titleEn: string;
  titlePt: string;
  sceneId: SceneId;
  mechanic: MechanicId;
  rewardId: string;
  rewardLabelPt: string;
  steps: readonly MissionStepDef[];
}

export interface ReviewTemplate {
  id: string;
  wordId: string;
  skill: SkillKind;
  contextId: string;
  promptEn: string;
  promptPt: string;
  audioRelPath: string;
  correctOptionId: string;
  options: readonly MissionOption[];
}

export const MVP_SCENES: readonly SceneDef[] = [
  { id: 'S01', titleEn: 'Bedroom', titlePt: 'Quarto', bgRelPath: 'backgrounds/room-s01-bedroom.png' },
  { id: 'S02', titleEn: 'Living Room', titlePt: 'Sala', bgRelPath: 'backgrounds/room-s02-living.png' },
  { id: 'S03', titleEn: 'Kitchen', titlePt: 'Cozinha', bgRelPath: 'backgrounds/room-s03-kitchen.png' },
  { id: 'S04', titleEn: 'Bathroom', titlePt: 'Banheiro', bgRelPath: 'backgrounds/room-s04-bathroom.png' },
  { id: 'S05', titleEn: 'Garden', titlePt: 'Jardim', bgRelPath: 'backgrounds/room-s05-garden.png' },
];

const RAW_WORDS: readonly [string, string, string, SceneId][] = [
  ['W001', 'bed', 'cama', 'S01'],
  ['W002', 'pillow', 'travesseiro', 'S01'],
  ['W003', 'blanket', 'cobertor', 'S01'],
  ['W004', 'ball', 'bola', 'S01'],
  ['W005', 'doll', 'boneca', 'S01'],
  ['W006', 'book', 'livro', 'S01'],
  ['W007', 'shirt', 'camiseta', 'S01'],
  ['W008', 'shoes', 'sapatos', 'S01'],
  ['W009', 'red', 'vermelho', 'S01'],
  ['W010', 'blue', 'azul', 'S01'],
  ['W011', 'chair', 'cadeira', 'S02'],
  ['W012', 'sofa', 'sofá', 'S02'],
  ['W013', 'door', 'porta', 'S02'],
  ['W014', 'window', 'janela', 'S02'],
  ['W015', 'lamp', 'luminária', 'S02'],
  ['W016', 'box', 'caixa', 'S02'],
  ['W017', 'cat', 'gato', 'S02'],
  ['W018', 'small', 'pequeno', 'S02'],
  ['W019', 'big', 'grande', 'S02'],
  ['W020', 'open', 'abrir', 'S02'],
  ['W021', 'water', 'água', 'S03'],
  ['W022', 'bowl', 'tigela', 'S03'],
  ['W023', 'table', 'mesa', 'S03'],
  ['W024', 'apple', 'maçã', 'S03'],
  ['W025', 'banana', 'banana', 'S03'],
  ['W026', 'bread', 'pão', 'S03'],
  ['W027', 'cup', 'xícara', 'S03'],
  ['W028', 'spoon', 'colher', 'S03'],
  ['W029', 'milk', 'leite', 'S03'],
  ['W030', 'juice', 'suco', 'S03'],
  ['W031', 'soap', 'sabonete', 'S04'],
  ['W032', 'towel', 'toalha', 'S04'],
  ['W033', 'brush', 'escova', 'S04'],
  ['W034', 'toothbrush', 'escova de dentes', 'S04'],
  ['W035', 'mirror', 'espelho', 'S04'],
  ['W036', 'wash', 'lavar', 'S04'],
  ['W037', 'clean', 'limpo', 'S04'],
  ['W038', 'hands', 'mãos', 'S04'],
  ['W039', 'teeth', 'dentes', 'S04'],
  ['W040', 'white', 'branco', 'S04'],
  ['W041', 'tree', 'árvore', 'S05'],
  ['W042', 'flower', 'flor', 'S05'],
  ['W043', 'bird', 'pássaro', 'S05'],
  ['W044', 'butterfly', 'borboleta', 'S05'],
  ['W045', 'grass', 'grama', 'S05'],
  ['W046', 'green', 'verde', 'S05'],
  ['W047', 'yellow', 'amarelo', 'S05'],
  ['W048', 'jump', 'pular', 'S05'],
  ['W049', 'run', 'correr', 'S05'],
  ['W050', 'sun', 'sol', 'S05'],
];

export const MVP_WORDS: readonly WordEntry[] = RAW_WORDS.map(([id, lemma, glossPt, sceneId]) => ({
  id,
  lemma,
  glossPt,
  sceneId,
  audioRelPath: `audio/voice-${id.toLowerCase()}.mp3`,
}));

export const WORD_BY_ID = new Map<string, WordEntry>(MVP_WORDS.map((w) => [w.id, w]));

function buildOptions(targetId: string, distractorIds: readonly [string, string, string], hotspotTarget?: MissionOption['hotspotTarget']): readonly MissionOption[] {
  const target = WORD_BY_ID.get(targetId)!;
  const d1 = WORD_BY_ID.get(distractorIds[0])!;
  const d2 = WORD_BY_ID.get(distractorIds[1])!;
  const d3 = WORD_BY_ID.get(distractorIds[2])!;
  return [
    { id: target.lemma, labelEn: target.lemma, labelPt: target.glossPt, hotspotTarget },
    { id: d1.lemma, labelEn: d1.lemma, labelPt: d1.glossPt },
    { id: d2.lemma, labelEn: d2.lemma, labelPt: d2.glossPt },
    { id: d3.lemma, labelEn: d3.lemma, labelPt: d3.glossPt },
  ];
}

function step(params: {
  id: string;
  stepNumber: number;
  wordId: string;
  skill: SkillKind;
  contextId: string;
  instructionEn: string;
  instructionPt: string;
  distractors: readonly [string, string, string];
  orderedTokens?: readonly string[];
  storyCaptionEn?: string;
  hotspotTarget?: MissionOption['hotspotTarget'];
  audioRelPath?: string;
}): MissionStepDef {
  const w = WORD_BY_ID.get(params.wordId)!;
  return {
    id: params.id,
    stepNumber: params.stepNumber,
    wordId: params.wordId,
    skill: params.skill,
    contextId: params.contextId,
    instructionEn: params.instructionEn,
    instructionPt: params.instructionPt,
    hintEn: `Look for "${w.lemma}".`,
    hintPt: `Procure "${w.lemma}" (${w.glossPt}).`,
    audioRelPath: params.audioRelPath ?? w.audioRelPath,
    correctOptionId: w.lemma,
    orderedTokens: params.orderedTokens,
    storyCaptionEn: params.storyCaptionEn,
    options: buildOptions(params.wordId, params.distractors, params.hotspotTarget),
  };
}

export const MVP_MISSIONS: readonly MissionDef[] = [
  {
    id: 'M01',
    titleEn: 'Wake up',
    titlePt: 'Hora de acordar',
    sceneId: 'S01',
    mechanic: 'G02',
    rewardId: 'sticker-M01',
    rewardLabelPt: 'Figurinha: Cama quentinha',
    steps: [
      step({ id: 'm01-step-1', stepNumber: 1, wordId: 'W001', skill: 'listening', contextId: 'm01-bedroom-bed', instructionEn: 'Find the bed.', instructionPt: 'Encontre a cama.', distractors: ['W002', 'W003', 'W004'], hotspotTarget: 'table' }),
      step({ id: 'm01-step-2', stepNumber: 2, wordId: 'W002', skill: 'listening', contextId: 'm01-bedroom-pillow', instructionEn: 'Find the pillow.', instructionPt: 'Encontre o travesseiro.', distractors: ['W001', 'W003', 'W006'], hotspotTarget: 'water-bowl' }),
      step({ id: 'm01-step-3', stepNumber: 3, wordId: 'W003', skill: 'reading', contextId: 'm01-bedroom-blanket', instructionEn: 'Find the blanket.', instructionPt: 'Encontre o cobertor.', distractors: ['W001', 'W002', 'W005'], hotspotTarget: 'kitten' }),
    ],
  },
  {
    id: 'M02',
    titleEn: 'Play time',
    titlePt: 'Hora de brincar',
    sceneId: 'S01',
    mechanic: 'G01',
    rewardId: 'sticker-M02',
    rewardLabelPt: 'Figurinha: Brinquedos do quarto',
    steps: [
      step({ id: 'm02-step-1', stepNumber: 1, wordId: 'W004', skill: 'listening', contextId: 'm02-bedroom-ball', instructionEn: 'Touch the ball.', instructionPt: 'Toque na bola.', distractors: ['W005', 'W006', 'W001'] }),
      step({ id: 'm02-step-2', stepNumber: 2, wordId: 'W005', skill: 'listening', contextId: 'm02-bedroom-doll', instructionEn: 'Touch the doll.', instructionPt: 'Toque na boneca.', distractors: ['W004', 'W006', 'W007'] }),
      step({ id: 'm02-step-3', stepNumber: 3, wordId: 'W006', skill: 'reading', contextId: 'm02-bedroom-book', instructionEn: 'Touch the book.', instructionPt: 'Toque no livro.', distractors: ['W004', 'W005', 'W008'] }),
    ],
  },
  {
    id: 'M03',
    titleEn: 'Get dressed',
    titlePt: 'Hora de se vestir',
    sceneId: 'S01',
    mechanic: 'G03',
    rewardId: 'sticker-M03',
    rewardLabelPt: 'Figurinha: Roupas da manhã',
    steps: [
      step({ id: 'm03-step-1', stepNumber: 1, wordId: 'W007', skill: 'listening', contextId: 'm03-bedroom-shirt', instructionEn: 'Put on the shirt.', instructionPt: 'Vista a camiseta.', distractors: ['W008', 'W004', 'W006'] }),
      step({ id: 'm03-step-2', stepNumber: 2, wordId: 'W008', skill: 'listening', contextId: 'm03-bedroom-shoes', instructionEn: 'Put on the shoes.', instructionPt: 'Calce os sapatos.', distractors: ['W007', 'W002', 'W003'] }),
      step({ id: 'm03-step-3', stepNumber: 3, wordId: 'W010', skill: 'recall', contextId: 'm03-bedroom-blue', instructionEn: 'Choose the blue shirt.', instructionPt: 'Escolha a camiseta azul.', distractors: ['W009', 'W046', 'W047'] }),
    ],
  },
  {
    id: 'M04',
    titleEn: 'Color story',
    titlePt: 'História das cores',
    sceneId: 'S01',
    mechanic: 'G05',
    rewardId: 'sticker-M04',
    rewardLabelPt: 'Figurinha: Bola colorida',
    steps: [
      step({ id: 'm04-step-1', stepNumber: 1, wordId: 'W009', skill: 'reading', contextId: 'm04-story-red', instructionEn: 'Find the red ball.', instructionPt: 'Encontre a bola vermelha.', storyCaptionEn: 'The kitten spots a bright toy!', distractors: ['W010', 'W046', 'W047'] }),
      step({ id: 'm04-step-2', stepNumber: 2, wordId: 'W010', skill: 'reading', contextId: 'm04-story-blue', instructionEn: 'Find the blue book.', instructionPt: 'Encontre o livro azul.', storyCaptionEn: 'Time to pick a story!', distractors: ['W009', 'W040', 'W047'] }),
      step({ id: 'm04-step-3', stepNumber: 3, wordId: 'W004', skill: 'recall', contextId: 'm04-story-ball', instructionEn: 'Choose the ball for the kitten.', instructionPt: 'Escolha a bola para a gatinha.', storyCaptionEn: 'Let us play together!', distractors: ['W005', 'W006', 'W007'] }),
    ],
  },
  {
    id: 'M05',
    titleEn: 'Living room',
    titlePt: 'Na sala',
    sceneId: 'S02',
    mechanic: 'G02',
    rewardId: 'sticker-M05',
    rewardLabelPt: 'Figurinha: Sala aconchegante',
    steps: [
      step({ id: 'm05-step-1', stepNumber: 1, wordId: 'W011', skill: 'listening', contextId: 'm05-living-chair', instructionEn: 'Find the chair.', instructionPt: 'Encontre a cadeira.', distractors: ['W012', 'W015', 'W016'], hotspotTarget: 'table' }),
      step({ id: 'm05-step-2', stepNumber: 2, wordId: 'W012', skill: 'listening', contextId: 'm05-living-sofa', instructionEn: 'Find the sofa.', instructionPt: 'Encontre o sofá.', distractors: ['W011', 'W013', 'W014'], hotspotTarget: 'kitten' }),
      step({ id: 'm05-step-3', stepNumber: 3, wordId: 'W015', skill: 'reading', contextId: 'm05-living-lamp', instructionEn: 'Find the lamp.', instructionPt: 'Encontre a luminária.', distractors: ['W011', 'W012', 'W016'], hotspotTarget: 'water-bowl' }),
    ],
  },
  {
    id: 'M06',
    titleEn: 'Look outside',
    titlePt: 'Olhar lá fora',
    sceneId: 'S02',
    mechanic: 'G03',
    rewardId: 'sticker-M06',
    rewardLabelPt: 'Figurinha: Janela ensolarada',
    steps: [
      step({ id: 'm06-step-1', stepNumber: 1, wordId: 'W013', skill: 'listening', contextId: 'm06-living-door', instructionEn: 'Open the door.', instructionPt: 'Abra a porta.', distractors: ['W014', 'W016', 'W011'] }),
      step({ id: 'm06-step-2', stepNumber: 2, wordId: 'W014', skill: 'listening', contextId: 'm06-living-window', instructionEn: 'Find the window.', instructionPt: 'Encontre a janela.', distractors: ['W013', 'W015', 'W012'], hotspotTarget: 'window' }),
      step({ id: 'm06-step-3', stepNumber: 3, wordId: 'W020', skill: 'recall', contextId: 'm06-living-open', instructionEn: 'Open the box.', instructionPt: 'Abra a caixa.', distractors: ['W018', 'W019', 'W016'] }),
    ],
  },
  {
    id: 'M07',
    titleEn: 'Big and small',
    titlePt: 'Grande e pequeno',
    sceneId: 'S02',
    mechanic: 'G01',
    rewardId: 'sticker-M07',
    rewardLabelPt: 'Figurinha: Caixinhas surpresa',
    steps: [
      step({ id: 'm07-step-1', stepNumber: 1, wordId: 'W018', skill: 'listening', contextId: 'm07-living-small', instructionEn: 'Touch the small box.', instructionPt: 'Toque na caixa pequena.', distractors: ['W019', 'W016', 'W017'] }),
      step({ id: 'm07-step-2', stepNumber: 2, wordId: 'W019', skill: 'listening', contextId: 'm07-living-big', instructionEn: 'Touch the big box.', instructionPt: 'Toque na caixa grande.', distractors: ['W018', 'W016', 'W011'] }),
      step({ id: 'm07-step-3', stepNumber: 3, wordId: 'W017', skill: 'reading', contextId: 'm07-living-cat', instructionEn: 'Touch the cat.', instructionPt: 'Toque no gato.', distractors: ['W016', 'W012', 'W015'] }),
    ],
  },
  {
    id: 'M08',
    titleEn: 'Tidy up',
    titlePt: 'Organizar a sala',
    sceneId: 'S02',
    mechanic: 'G04',
    rewardId: 'sticker-M08',
    rewardLabelPt: 'Figurinha: Sala arrumada',
    steps: [
      step({ id: 'm08-step-1', stepNumber: 1, wordId: 'W016', skill: 'recall', contextId: 'm08-order-box', instructionEn: 'Make the phrase: the box.', instructionPt: 'Monte a frase: the box (a caixa).', orderedTokens: ['the', 'box'], distractors: ['W011', 'W013', 'W014'] }),
      step({ id: 'm08-step-2', stepNumber: 2, wordId: 'W011', skill: 'recall', contextId: 'm08-order-chair', instructionEn: 'Make the phrase: the chair.', instructionPt: 'Monte a frase: the chair (a cadeira).', orderedTokens: ['the', 'chair'], distractors: ['W012', 'W016', 'W015'] }),
      step({ id: 'm08-step-3', stepNumber: 3, wordId: 'W020', skill: 'recall', contextId: 'm08-order-open', instructionEn: 'Make the phrase: open the door.', instructionPt: 'Monte a frase: open the door (abrir a porta).', orderedTokens: ['open', 'the', 'door'], distractors: ['W013', 'W014', 'W016'] }),
    ],
  },
  {
    id: 'M09',
    titleEn: 'Water for the kitten',
    titlePt: 'Água para a gatinha',
    sceneId: 'S03',
    mechanic: 'G03',
    rewardId: 'sticker-M09',
    rewardLabelPt: 'Figurinha: Tigela de água na cozinha',
    steps: [
      step({ id: 'm09-step-1', stepNumber: 1, wordId: 'W021', skill: 'listening', contextId: 'm09-kitchen-water', instructionEn: 'Give the kitten some water.', instructionPt: 'Dê um pouco de água para a gatinha.', distractors: ['W029', 'W030', 'W026'], hotspotTarget: 'water-bowl', audioRelPath: 'audio/voice-water.mp3' }),
      step({ id: 'm09-step-2', stepNumber: 2, wordId: 'W022', skill: 'listening', contextId: 'm09-kitchen-bowl', instructionEn: 'Find the bowl.', instructionPt: 'Encontre a tigela.', distractors: ['W027', 'W028', 'W024'], hotspotTarget: 'water-bowl', audioRelPath: 'audio/voice-bowl.mp3' }),
      step({ id: 'm09-step-3', stepNumber: 3, wordId: 'W023', skill: 'recall', contextId: 'm09-kitchen-table', instructionEn: 'Put the bowl on the table.', instructionPt: 'Coloque a tigela na mesa.', distractors: ['W011', 'W012', 'W013'], hotspotTarget: 'table', audioRelPath: 'audio/voice-table.mp3' }),
    ],
  },
  {
    id: 'M10',
    titleEn: 'Snack time',
    titlePt: 'Hora do lanche',
    sceneId: 'S03',
    mechanic: 'G01',
    rewardId: 'sticker-M10',
    rewardLabelPt: 'Figurinha: Lanche gostoso',
    steps: [
      step({ id: 'm10-step-1', stepNumber: 1, wordId: 'W024', skill: 'listening', contextId: 'm10-kitchen-apple', instructionEn: 'Touch the apple.', instructionPt: 'Toque na maçã.', distractors: ['W025', 'W026', 'W027'] }),
      step({ id: 'm10-step-2', stepNumber: 2, wordId: 'W025', skill: 'listening', contextId: 'm10-kitchen-banana', instructionEn: 'Touch the banana.', instructionPt: 'Toque na banana.', distractors: ['W024', 'W026', 'W028'] }),
      step({ id: 'm10-step-3', stepNumber: 3, wordId: 'W026', skill: 'reading', contextId: 'm10-kitchen-bread', instructionEn: 'Touch the bread.', instructionPt: 'Toque no pão.', distractors: ['W024', 'W025', 'W022'] }),
    ],
  },
  {
    id: 'M11',
    titleEn: 'Set the table',
    titlePt: 'Arrumar a mesa',
    sceneId: 'S03',
    mechanic: 'G02',
    rewardId: 'sticker-M11',
    rewardLabelPt: 'Figurinha: Mesa posta',
    steps: [
      step({ id: 'm11-step-1', stepNumber: 1, wordId: 'W027', skill: 'listening', contextId: 'm11-kitchen-cup', instructionEn: 'Find the cup.', instructionPt: 'Encontre a xícara.', distractors: ['W028', 'W022', 'W023'], hotspotTarget: 'water-bowl' }),
      step({ id: 'm11-step-2', stepNumber: 2, wordId: 'W028', skill: 'listening', contextId: 'm11-kitchen-spoon', instructionEn: 'Find the spoon.', instructionPt: 'Encontre a colher.', distractors: ['W027', 'W022', 'W023'], hotspotTarget: 'kitten' }),
      step({ id: 'm11-step-3', stepNumber: 3, wordId: 'W023', skill: 'reading', contextId: 'm11-kitchen-table', instructionEn: 'Find the table.', instructionPt: 'Encontre a mesa.', distractors: ['W027', 'W028', 'W022'], hotspotTarget: 'table' }),
    ],
  },
  {
    id: 'M12',
    titleEn: 'Breakfast story',
    titlePt: 'História do café',
    sceneId: 'S03',
    mechanic: 'G05',
    rewardId: 'sticker-M12',
    rewardLabelPt: 'Figurinha: Café da manhã',
    steps: [
      step({ id: 'm12-step-1', stepNumber: 1, wordId: 'W029', skill: 'reading', contextId: 'm12-story-milk', instructionEn: 'Choose milk for your breakfast.', instructionPt: 'Escolha leite para o seu café.', storyCaptionEn: 'Good morning! What is for your breakfast?', distractors: ['W030', 'W021', 'W026'] }),
      step({ id: 'm12-step-2', stepNumber: 2, wordId: 'W030', skill: 'reading', contextId: 'm12-story-juice', instructionEn: 'Choose juice for your breakfast.', instructionPt: 'Escolha suco para o seu café.', storyCaptionEn: 'Fresh fruit juice on the table!', distractors: ['W029', 'W021', 'W024'] }),
      step({ id: 'm12-step-3', stepNumber: 3, wordId: 'W021', skill: 'recall', contextId: 'm12-story-water', instructionEn: 'Give the kitten water.', instructionPt: 'Dê água para a gatinha.', storyCaptionEn: 'The kitten drinks fresh water only!', distractors: ['W029', 'W030', 'W027'] }),
    ],
  },
  {
    id: 'M13',
    titleEn: 'Wash up',
    titlePt: 'Hora de lavar as mãos',
    sceneId: 'S04',
    mechanic: 'G03',
    rewardId: 'sticker-M13',
    rewardLabelPt: 'Figurinha: Mãos limpinhas',
    steps: [
      step({ id: 'm13-step-1', stepNumber: 1, wordId: 'W031', skill: 'listening', contextId: 'm13-bath-soap', instructionEn: 'Pick up the soap.', instructionPt: 'Pegue o sabonete.', distractors: ['W032', 'W033', 'W035'] }),
      step({ id: 'm13-step-2', stepNumber: 2, wordId: 'W038', skill: 'listening', contextId: 'm13-bath-hands', instructionEn: 'Wash your hands.', instructionPt: 'Lave as mãos.', distractors: ['W039', 'W031', 'W032'] }),
      step({ id: 'm13-step-3', stepNumber: 3, wordId: 'W032', skill: 'recall', contextId: 'm13-bath-towel', instructionEn: 'Pick up the towel.', instructionPt: 'Pegue a toalha.', distractors: ['W031', 'W033', 'W034'] }),
    ],
  },
  {
    id: 'M14',
    titleEn: 'Ready for the day',
    titlePt: 'Pronta para o dia',
    sceneId: 'S04',
    mechanic: 'G02',
    rewardId: 'sticker-M14',
    rewardLabelPt: 'Figurinha: Espelho brilhante',
    steps: [
      step({ id: 'm14-step-1', stepNumber: 1, wordId: 'W034', skill: 'listening', contextId: 'm14-bath-toothbrush', instructionEn: 'Find the toothbrush.', instructionPt: 'Encontre a escova de dentes.', distractors: ['W033', 'W035', 'W031'], hotspotTarget: 'water-bowl' }),
      step({ id: 'm14-step-2', stepNumber: 2, wordId: 'W035', skill: 'listening', contextId: 'm14-bath-mirror', instructionEn: 'Find the mirror.', instructionPt: 'Encontre o espelho.', distractors: ['W034', 'W033', 'W032'], hotspotTarget: 'window' }),
      step({ id: 'm14-step-3', stepNumber: 3, wordId: 'W033', skill: 'reading', contextId: 'm14-bath-brush', instructionEn: 'Find the brush.', instructionPt: 'Encontre a escova.', distractors: ['W034', 'W035', 'W031'], hotspotTarget: 'table' }),
    ],
  },
  {
    id: 'M15',
    titleEn: 'Clean routine',
    titlePt: 'Rotina de higiene',
    sceneId: 'S04',
    mechanic: 'G04',
    rewardId: 'sticker-M15',
    rewardLabelPt: 'Figurinha: Rotina completa',
    steps: [
      step({ id: 'm15-step-1', stepNumber: 1, wordId: 'W036', skill: 'recall', contextId: 'm15-order-wash', instructionEn: 'Make the phrase: wash hands.', instructionPt: 'Monte a frase: wash hands (lavar as mãos).', orderedTokens: ['wash', 'hands'], distractors: ['W037', 'W038', 'W039'] }),
      step({ id: 'm15-step-2', stepNumber: 2, wordId: 'W037', skill: 'recall', contextId: 'm15-order-clean', instructionEn: 'Make the phrase: clean hands.', instructionPt: 'Monte a frase: clean hands (mãos limpas).', orderedTokens: ['clean', 'hands'], distractors: ['W036', 'W038', 'W040'] }),
      step({ id: 'm15-step-3', stepNumber: 3, wordId: 'W039', skill: 'recall', contextId: 'm15-order-teeth', instructionEn: 'Make the phrase: brush teeth.', instructionPt: 'Monte a frase: brush teeth (escovar os dentes).', orderedTokens: ['brush', 'teeth'], distractors: ['W033', 'W036', 'W038'] }),
    ],
  },
  {
    id: 'M16',
    titleEn: 'White towel',
    titlePt: 'Toalha branquinha',
    sceneId: 'S04',
    mechanic: 'G05',
    rewardId: 'sticker-M16',
    rewardLabelPt: 'Figurinha: Toalha fofinha',
    steps: [
      step({ id: 'm16-step-1', stepNumber: 1, wordId: 'W040', skill: 'reading', contextId: 'm16-story-white', instructionEn: 'Choose the white towel.', instructionPt: 'Escolha a toalha branca.', storyCaptionEn: 'Time to dry our paws!', distractors: ['W009', 'W010', 'W046'] }),
      step({ id: 'm16-step-2', stepNumber: 2, wordId: 'W037', skill: 'reading', contextId: 'm16-story-clean', instructionEn: 'Find the clean towel.', instructionPt: 'Encontre a toalha limpa.', storyCaptionEn: 'Nice and fresh!', distractors: ['W031', 'W032', 'W035'] }),
      step({ id: 'm16-step-3', stepNumber: 3, wordId: 'W036', skill: 'recall', contextId: 'm16-story-wash', instructionEn: 'Wash your hands.', instructionPt: 'Lave as mãos.', storyCaptionEn: 'All clean before going outside!', distractors: ['W038', 'W031', 'W032'] }),
    ],
  },
  {
    id: 'M17',
    titleEn: 'In the garden',
    titlePt: 'No jardim',
    sceneId: 'S05',
    mechanic: 'G02',
    rewardId: 'sticker-M17',
    rewardLabelPt: 'Figurinha: Árvore do jardim',
    steps: [
      step({ id: 'm17-step-1', stepNumber: 1, wordId: 'W041', skill: 'listening', contextId: 'm17-garden-tree', instructionEn: 'Find the tree.', instructionPt: 'Encontre a árvore.', distractors: ['W042', 'W045', 'W050'], hotspotTarget: 'table' }),
      step({ id: 'm17-step-2', stepNumber: 2, wordId: 'W042', skill: 'listening', contextId: 'm17-garden-flower', instructionEn: 'Find the flower.', instructionPt: 'Encontre a flor.', distractors: ['W041', 'W045', 'W044'], hotspotTarget: 'water-bowl' }),
      step({ id: 'm17-step-3', stepNumber: 3, wordId: 'W045', skill: 'reading', contextId: 'm17-garden-grass', instructionEn: 'Find the grass.', instructionPt: 'Encontre a grama.', distractors: ['W041', 'W042', 'W043'], hotspotTarget: 'kitten' }),
    ],
  },
  {
    id: 'M18',
    titleEn: 'Little animals',
    titlePt: 'Pequenos animais',
    sceneId: 'S05',
    mechanic: 'G01',
    rewardId: 'sticker-M18',
    rewardLabelPt: 'Figurinha: Amiguinhos do jardim',
    steps: [
      step({ id: 'm18-step-1', stepNumber: 1, wordId: 'W043', skill: 'listening', contextId: 'm18-garden-bird', instructionEn: 'Touch the bird.', instructionPt: 'Toque no pássaro.', distractors: ['W044', 'W042', 'W041'] }),
      step({ id: 'm18-step-2', stepNumber: 2, wordId: 'W044', skill: 'listening', contextId: 'm18-garden-butterfly', instructionEn: 'Touch the butterfly.', instructionPt: 'Toque na borboleta.', distractors: ['W043', 'W042', 'W050'] }),
      step({ id: 'm18-step-3', stepNumber: 3, wordId: 'W046', skill: 'reading', contextId: 'm18-garden-green', instructionEn: 'Touch the green leaf.', instructionPt: 'Toque na folha verde.', distractors: ['W047', 'W009', 'W010'] }),
    ],
  },
  {
    id: 'M19',
    titleEn: 'Sunny day',
    titlePt: 'Dia ensolarado',
    sceneId: 'S05',
    mechanic: 'G05',
    rewardId: 'sticker-M19',
    rewardLabelPt: 'Figurinha: Sol brilhante',
    steps: [
      step({ id: 'm19-step-1', stepNumber: 1, wordId: 'W050', skill: 'reading', contextId: 'm19-story-sun', instructionEn: 'Find the sun.', instructionPt: 'Encontre o sol.', storyCaptionEn: 'What a warm sunny afternoon!', distractors: ['W041', 'W042', 'W043'] }),
      step({ id: 'm19-step-2', stepNumber: 2, wordId: 'W047', skill: 'reading', contextId: 'm19-story-yellow', instructionEn: 'Choose the yellow flower.', instructionPt: 'Escolha a flor amarela.', storyCaptionEn: 'Look at the bright petals!', distractors: ['W046', 'W009', 'W010'] }),
      step({ id: 'm19-step-3', stepNumber: 3, wordId: 'W046', skill: 'recall', contextId: 'm19-story-green', instructionEn: 'Choose the green grass.', instructionPt: 'Escolha a grama verde.', storyCaptionEn: 'Soft grass to rest on!', distractors: ['W047', 'W040', 'W009'] }),
    ],
  },
  {
    id: 'M20',
    titleEn: 'Play outside',
    titlePt: 'Brincar lá fora',
    sceneId: 'S05',
    mechanic: 'G03',
    rewardId: 'sticker-M20',
    rewardLabelPt: 'Figurinha: Gatinha feliz no jardim',
    steps: [
      step({ id: 'm20-step-1', stepNumber: 1, wordId: 'W048', skill: 'listening', contextId: 'm20-garden-jump', instructionEn: 'Make the kitten jump.', instructionPt: 'Faça a gatinha pular.', distractors: ['W049', 'W020', 'W036'] }),
      step({ id: 'm20-step-2', stepNumber: 2, wordId: 'W049', skill: 'listening', contextId: 'm20-garden-run', instructionEn: 'Make the kitten run.', instructionPt: 'Faça a gatinha correr.', distractors: ['W048', 'W020', 'W036'] }),
      step({ id: 'm20-step-3', stepNumber: 3, wordId: 'W041', skill: 'recall', contextId: 'm20-garden-tree', instructionEn: 'Find the tree.', instructionPt: 'Encontre a árvore.', distractors: ['W042', 'W045', 'W050'] }),
    ],
  },
];

export const MISSION_BY_ID = new Map<string, MissionDef>(MVP_MISSIONS.map((m) => [m.id, m]));

/**
 * 50 review templates providing a distinct contextId per word so consolidation (>=2 distinct contexts)
 * is reachable for every target W001..W050 (LEARNING-ENGINE.md + W05.md).
 */
export const REVIEW_TEMPLATES: readonly ReviewTemplate[] = MVP_WORDS.map((w, idx) => {
  const d1 = MVP_WORDS[(idx + 1) % MVP_WORDS.length];
  const d2 = MVP_WORDS[(idx + 2) % MVP_WORDS.length];
  const d3 = MVP_WORDS[(idx + 3) % MVP_WORDS.length];
  return {
    id: `review-${w.id}`,
    wordId: w.id,
    skill: idx % 3 === 0 ? 'listening' : idx % 3 === 1 ? 'reading' : 'recall',
    contextId: `review-ctx-${w.id.toLowerCase()}`,
    promptEn: `Review: find "${w.lemma}".`,
    promptPt: `Revisão: encontre "${w.lemma}" (${w.glossPt}).`,
    audioRelPath: w.audioRelPath,
    correctOptionId: w.lemma,
    options: [
      { id: w.lemma, labelEn: w.lemma, labelPt: w.glossPt },
      { id: d1.lemma, labelEn: d1.lemma, labelPt: d1.glossPt },
      { id: d2.lemma, labelEn: d2.lemma, labelPt: d2.glossPt },
      { id: d3.lemma, labelEn: d3.lemma, labelPt: d3.glossPt },
    ],
  };
});

export const REVIEW_TEMPLATE_BY_WORD = new Map<string, ReviewTemplate>(
  REVIEW_TEMPLATES.map((t) => [t.wordId, t])
);

// Stable within a run, including replay and restoration.
export function shuffledOptions<T>(options: readonly T[], seed: string): T[] {
  let state = 2166136261;
  for (const char of seed) state = Math.imul(state ^ char.charCodeAt(0), 16777619) >>> 0;
  const result = [...options];
  for (let i = result.length - 1; i > 0; i--) {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    const j = Math.floor((state / 4294967296) * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

export function selectOptionsForCount(
  stepDef: Pick<MissionStepDef, 'options' | 'correctOptionId'>,
  optionCount: 2 | 3 | 4,
  seed = ''
): readonly MissionOption[] {
  const correct = stepDef.options.find((o) => o.id === stepDef.correctOptionId);
  const distractors = stepDef.options.filter((o) => o.id !== stepDef.correctOptionId);
  const selected = correct ? [correct, ...distractors.slice(0, optionCount - 1)] : stepDef.options.slice(0, optionCount);
  return shuffledOptions(selected, seed + ':' + stepDef.correctOptionId + ':' + optionCount);
}

export function getLevelOptionCount(level: LearnerLevel): 2 | 3 | 4 {
  if (level === 'intro') return 2;
  if (level === 'basic') return 3;
  return 4;
}
