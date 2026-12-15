export interface GardenMission {
  id: string;
  titleEn: string;
  titlePt: string;
  promptEn: string;
  promptPt: string;
  targetWordEn: string;
  speakPhraseEn: string;
  options: Array<{ id: string; labelEn: string }>;
  rewardLabelPt: string;
}

export const GARDEN_MISSIONS: readonly GardenMission[] = [
  {
    id: 'GM01',
    titleEn: 'Sunny Morning',
    titlePt: 'Manhã Ensolarada',
    promptEn: 'It is sunny today! Tap the sun.',
    promptPt: 'Está ensolarado hoje! Toque no sol.',
    targetWordEn: 'sun',
    speakPhraseEn: 'It is sunny today!',
    options: [
      { id: 'sun', labelEn: 'Sun' },
      { id: 'tree', labelEn: 'Tree' },
      { id: 'bench', labelEn: 'Bench' },
    ],
    rewardLabelPt: 'Selo do Jardim: Sol Brilhante',
  },
  {
    id: 'GM02',
    titleEn: 'Hello, Butterfly!',
    titlePt: 'Olá, Borboleta!',
    promptEn: 'I see a colorful butterfly in the garden.',
    promptPt: 'Eu vejo uma borboleta colorida no jardim.',
    targetWordEn: 'butterfly',
    speakPhraseEn: 'I see a butterfly!',
    options: [
      { id: 'butterfly', labelEn: 'Butterfly' },
      { id: 'bird', labelEn: 'Bird' },
      { id: 'flower', labelEn: 'Flower' },
    ],
    rewardLabelPt: 'Selo do Jardim: Borboleta',
  },
  {
    id: 'GM03',
    titleEn: 'Little Bird',
    titlePt: 'Passarinho Cantor',
    promptEn: 'Listen! The little bird is singing.',
    promptPt: 'Ouça! O passarinho está cantando.',
    targetWordEn: 'bird',
    speakPhraseEn: 'The little bird is singing!',
    options: [
      { id: 'bird', labelEn: 'Bird' },
      { id: 'leaf', labelEn: 'Leaf' },
      { id: 'sky', labelEn: 'Sky' },
    ],
    rewardLabelPt: 'Selo do Jardim: Passarinho',
  },
  {
    id: 'GM04',
    titleEn: 'Under the Tree',
    titlePt: 'Debaixo da Árvore',
    promptEn: 'Kitty rests under the big green tree.',
    promptPt: 'A gatinha descansa debaixo da grande árvore verde.',
    targetWordEn: 'tree',
    speakPhraseEn: 'This is a big green tree.',
    options: [
      { id: 'tree', labelEn: 'Tree' },
      { id: 'flower', labelEn: 'Flower' },
      { id: 'water', labelEn: 'Water' },
    ],
    rewardLabelPt: 'Selo do Jardim: Árvore Verde',
  },
  {
    id: 'GM05',
    titleEn: 'Pink Flower',
    titlePt: 'Florzinha Rosa',
    promptEn: 'Find the pretty flower for kitty.',
    promptPt: 'Encontre a florzinha bonita para a gatinha.',
    targetWordEn: 'flower',
    speakPhraseEn: 'Look at the pretty flower!',
    options: [
      { id: 'flower', labelEn: 'Flower' },
      { id: 'bench', labelEn: 'Bench' },
      { id: 'sun', labelEn: 'Sun' },
    ],
    rewardLabelPt: 'Selo do Jardim: Flor Rosa',
  },
  {
    id: 'GM06',
    titleEn: 'Garden Bench',
    titlePt: 'Banco do Jardim',
    promptEn: 'Let us sit together on the bench!',
    promptPt: 'Vamos sentar juntas no banco!',
    targetWordEn: 'bench',
    speakPhraseEn: 'Let us sit on the bench.',
    options: [
      { id: 'bench', labelEn: 'Bench' },
      { id: 'tree', labelEn: 'Tree' },
      { id: 'bird', labelEn: 'Bird' },
    ],
    rewardLabelPt: 'Selo do Jardim: Banco Aconchegante',
  },
  {
    id: 'GM07',
    titleEn: 'Green Leaf',
    titlePt: 'Folha Verdinha',
    promptEn: 'A soft green leaf fell on the grass.',
    promptPt: 'Uma folha verdinha caiu na grama.',
    targetWordEn: 'leaf',
    speakPhraseEn: 'I found a green leaf!',
    options: [
      { id: 'leaf', labelEn: 'Leaf' },
      { id: 'sun', labelEn: 'Sun' },
      { id: 'sky', labelEn: 'Sky' },
    ],
    rewardLabelPt: 'Selo do Jardim: Folha Verde',
  },
  {
    id: 'GM08',
    titleEn: 'Blue Sky',
    titlePt: 'Céu Azul',
    promptEn: 'Look up! What a bright blue sky!',
    promptPt: 'Olhe para cima! Que céu azul brilhante!',
    targetWordEn: 'sky',
    speakPhraseEn: 'Look at the blue sky!',
    options: [
      { id: 'sky', labelEn: 'Sky' },
      { id: 'flower', labelEn: 'Flower' },
      { id: 'butterfly', labelEn: 'Butterfly' },
    ],
    rewardLabelPt: 'Selo do Jardim: Céu Azul',
  },
  {
    id: 'GM09',
    titleEn: 'Water the Plants',
    titlePt: 'Regar as Plantas',
    promptEn: 'Plants need fresh water to grow.',
    promptPt: 'As plantas precisam de água fresca para crescer.',
    targetWordEn: 'water',
    speakPhraseEn: 'Plants need fresh water.',
    options: [
      { id: 'water', labelEn: 'Water' },
      { id: 'bench', labelEn: 'Bench' },
      { id: 'leaf', labelEn: 'Leaf' },
    ],
    rewardLabelPt: 'Selo do Jardim: Regador',
  },
  {
    id: 'GM10',
    titleEn: 'Happy Garden',
    titlePt: 'Jardim Feliz',
    promptEn: 'Kitty is happy in the garden! Let us play!',
    promptPt: 'A gatinha está feliz no jardim! Vamos brincar!',
    targetWordEn: 'happy',
    speakPhraseEn: 'Kitty is happy in the garden!',
    options: [
      { id: 'happy', labelEn: 'Happy' },
      { id: 'tree', labelEn: 'Tree' },
      { id: 'sun', labelEn: 'Sun' },
    ],
    rewardLabelPt: 'Troféu Mundo 2: My Garden',
  },
];

// Reuse catalog IDs when possible so practice contributes to the same word history.
import { MVP_WORDS, type ReviewTemplate } from './mvpCatalog';

export function gardenWordId(word: string): string {
  return MVP_WORDS.find(w => w.lemma === word)?.id ?? `G-${word}`;
}

export const GARDEN_REVIEW_TEMPLATES: readonly ReviewTemplate[] = GARDEN_MISSIONS.map(m => ({
  id: `review-${m.id}`, wordId: gardenWordId(m.targetWordEn), skill: 'listening',
  contextId: `garden-review-${m.id}`, promptEn: `Find the ${m.targetWordEn}.`,
  promptPt: `Encontre ${m.targetWordEn}.`, audioRelPath: '',
  correctOptionId: m.targetWordEn,
  options: m.options.map(o => ({ ...o, labelPt: o.labelEn })),
}));
