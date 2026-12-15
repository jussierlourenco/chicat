import { describe, expect, it } from 'vitest';
import { GARDEN_MISSIONS } from '@/content/gardenCatalog';

describe('FR-014: Mundo 2 My Garden catalog', () => {
  it('defines 10 unique garden missions with valid target options', () => {
    expect(GARDEN_MISSIONS).toHaveLength(10);
    const ids = new Set(GARDEN_MISSIONS.map((m) => m.id));
    expect(ids.size).toBe(10);
    for (const mission of GARDEN_MISSIONS) {
      expect(mission.options.length).toBe(3);
      expect(mission.options.some((o) => o.id === mission.targetWordEn)).toBe(true);
      expect(mission.speakPhraseEn.length).toBeGreaterThan(3);
    }
  });
});
