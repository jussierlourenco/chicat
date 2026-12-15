import { describe, expect, it } from 'vitest';
import { advanceCity, CITY_CHAPTERS, cityInstruction, initialCity, nextCity, parseCity } from '@/domain/cityAdventure';
import { MVP_MISSIONS, REVIEW_TEMPLATES, selectOptionsForCount } from '@/content/mvpCatalog';
import { GARDEN_MISSIONS, GARDEN_REVIEW_TEMPLATES } from '@/content/gardenCatalog';

describe('Cidade debaixo do sofá', () => {
  it('permite tentar novamente e escolher qualquer rota e som', () => {
    const initial = initialCity();
    expect(cityInstruction(initial)).toBe('It is in the blue box.');
    const wrong = advanceCity(initial, 0);
    expect(wrong.step).toBe('find');
    expect(wrong.helped).toBe(true);
    let state = advanceCity(wrong, 1);
    state = advanceCity(state, 1);
    state = advanceCity(state, 0);
    expect(state.step).toBe('finish');
    expect(state.choices).toEqual([{ route: 1, sound: 0 }]);
    expect(nextCity(state).chapter).toBe(1);
  });
  it('conclui os cinco capítulos e restaura as escolhas', () => {
    let state = initialCity();
    for (let i = 0; i < CITY_CHAPTERS.length; i++) {
      state = advanceCity(state, state.target);
      state = advanceCity(state, i % 2);
      state = advanceCity(state, (i + 1) % 2);
      expect(state.step).toBe('finish');
      expect(parseCity(JSON.stringify(state))).toEqual(state);
      state = nextCity(state);
    }
    expect(state.choices).toHaveLength(5);
    expect(state.chapter).toBe(4);
    expect(nextCity(state)).toEqual(state);
  });
  it('rejeita checkpoints inválidos e ações fora da ordem', () => {
    expect(parseCity('{')).toEqual(initialCity());
    expect(parseCity('{"version":1,"chapter":99}')).toEqual(initialCity());
    expect(advanceCity(initialCity(), 9)).toEqual(initialCity());
    expect(nextCity(initialCity())).toEqual(initialCity());
  });
});

describe('Alternativas', () => {
  it('mantém o conjunto e a ordem estável e distribui a resposta por todas as posições', () => {
    const positions = new Set<number>();
    const steps = MVP_MISSIONS.flatMap(m => m.steps).filter(s => !s.orderedTokens);
    for (const step of steps) for (let seed = 0; seed < 12; seed++) {
      const options = selectOptionsForCount(step, 4, String(seed) + step.id);
      expect(options).toEqual(selectOptionsForCount(step, 4, String(seed) + step.id));
      expect(new Set(options.map(o => o.id)).size).toBe(4);
      positions.add(options.findIndex(o => o.id === step.correctOptionId));
    }
    expect([...positions].sort()).toEqual([0,1,2,3]);
    for (const template of REVIEW_TEMPLATES) {
      expect(selectOptionsForCount(template, 2, template.id).some(o=>o.id === template.correctOptionId)).toBe(true);
    }
  });
  it('oferece revisão para os alvos do jardim', () => {
    expect(GARDEN_REVIEW_TEMPLATES).toHaveLength(GARDEN_MISSIONS.length);
    for (const t of GARDEN_REVIEW_TEMPLATES) expect(t.options.some(o=>o.id === t.correctOptionId)).toBe(true);
  });
});
