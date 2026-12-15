// Story state is independent of rendering and can be restored from a local backup.
export const CITY_CHAPTERS = [
  { id: 'station', title: 'Estação sob o sofá', goal: 'Faça o trem partir', object: 'box', objectPt: 'caixa',
    words: ['W009', 'W010'], labels: ['red', 'blue'], noun: 'box', routes: ['Abrir a ponte de livro', 'Empurrar o degrau'],
    sounds: ['Xícara', 'Lata'], scene: 'station', phrase: 'It is in the' },
  { id: 'port', title: 'Porto da pia', goal: 'Leve a ratinha ao cais', object: 'cup', objectPt: 'xícara',
    words: ['W027', 'W022'], labels: ['cup', 'bowl'], noun: '', routes: ['Navegar na xícara', 'Navegar na tigela'],
    sounds: ['Gotas', 'Remo'], scene: 'port', phrase: 'Find the' },
  { id: 'forest', title: 'Floresta de meias', goal: 'Encontre o pássaro de papel', object: 'bird', objectPt: 'pássaro',
    words: ['W043', 'W042'], labels: ['bird', 'flower'], noun: '', routes: ['Abrir a trilha da árvore', 'Abrir a trilha das flores'],
    sounds: ['Assobio', 'Folhas'], scene: 'forest', phrase: 'Find the' },
  { id: 'cinema', title: 'Cinema do quarto', goal: 'Acenda o teatro de sombras', object: 'lamp', objectPt: 'luminária',
    words: ['W015', 'W006'], labels: ['lamp', 'book'], noun: '', routes: ['Projetar na parede', 'Projetar no cobertor'],
    sounds: ['Papel', 'Estrelas'], scene: 'cinema', phrase: 'Find the' },
  { id: 'show', title: 'Palco do jardim', goal: 'Dirija a apresentação', object: 'sun', objectPt: 'sol',
    words: ['W050', 'W041'], labels: ['sun', 'tree'], noun: '', routes: ['Entrada com salto', 'Entrada correndo'],
    sounds: ['Solo', 'Dueto'], scene: 'show', phrase: 'Find the' },
] as const;

export interface CityChoice { route: number; sound: number }
export interface CityState {
  version: 1;
  chapter: number;
  step: 'find' | 'route' | 'sound' | 'finish';
  choices: CityChoice[];
  target: number;
  helped: boolean;
  tried: boolean;
  custom: { chapter: number; target: number; side: number } | null;
  score: number[];
}

export function initialCity(): CityState {
  return { version: 1, chapter: 0, step: 'find', choices: [], target: 1, helped: false, tried: false, custom: null, score: [] };
}

export function parseCity(raw: string | null): CityState {
  if (!raw) return initialCity();
  try {
    const v = JSON.parse(raw) as CityState;
    const bit = (n: unknown) => n === 0 || n === 1;
    if (v.version !== 1 || !Number.isInteger(v.chapter) || v.chapter < 0 || v.chapter >= CITY_CHAPTERS.length ||
        !['find','route','sound','finish'].includes(v.step) || !bit(v.target) ||
        typeof v.helped !== 'boolean' || typeof v.tried !== 'boolean' ||
        !Array.isArray(v.choices) || v.choices.length > CITY_CHAPTERS.length ||
        !v.choices.every(c => c && bit(c.route) && bit(c.sound)) ||
        !Array.isArray(v.score) || v.score.length > 8 || !v.score.every(n => Number.isInteger(n) && n >= 0 && n <= 4) ||
        (v.custom !== null && (!v.custom || !Number.isInteger(v.custom.chapter) || v.custom.chapter < 0 ||
          v.custom.chapter >= CITY_CHAPTERS.length || !bit(v.custom.target) || !bit(v.custom.side)))) return initialCity();
    return v;
  } catch { return initialCity(); }
}

export function cityInstruction(state: CityState): string {
  const chapter = CITY_CHAPTERS[state.chapter];
  return chapter.noun
    ? `It is in the ${chapter.labels[state.target]} box.`
    : `${chapter.phrase} ${chapter.labels[state.target]}.`;
}

export function advanceCity(state: CityState, choice: number): CityState {
  if (choice !== 0 && choice !== 1) return state;
  if (state.step === 'find') {
    if (choice !== state.target) return { ...state, tried: true, helped: true };
    return { ...state, step: 'route' };
  }
  if (state.step === 'route') return { ...state, step: 'sound', choices: [
    ...state.choices.slice(0, state.chapter), { route: choice, sound: 0 },
  ] };
  if (state.step === 'sound') return { ...state, step: 'finish', choices: state.choices.map((c, i) =>
    i === state.chapter ? { ...c, sound: choice } : c) };
  return state;
}

export function nextCity(state: CityState): CityState {
  if (state.step !== 'finish' || state.chapter >= CITY_CHAPTERS.length - 1) return state;
  const chapter = state.chapter + 1;
  return { ...state, chapter, step: 'find', target: chapter % 2, helped: false, tried: false };
}

export const CITY_STORIES = [
  'Uma patinha puxou a colher para debaixo do sofá. A ratinha da estação precisa dela para tocar o sino do trem.',
  'O trem trouxe a ratinha até o porto. Ela precisa atravessar a água para entregar o convite do show.',
  'Um pássaro levou o convite para a floresta. A gatinha quer encontrá-lo e abrir uma trilha até o jardim.',
  'O teatro está escuro. Encontre a luz para projetar as sombras dos músicos.',
  'Todos chegaram ao jardim! Escolha como os músicos entram e prepare a apresentação.',
] as const;
