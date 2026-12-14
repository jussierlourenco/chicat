import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  M09_MISSION,
  getLevelOptionCount,
  selectOptionsForCount,
} from '@/content/m09Slice';
import type { LearnerLevel, PackManifest } from '@/domain/types';

function loadV1Manifest(): PackManifest {
  const manifestPath = resolve(__dirname, '../../public/packs/v1/manifest.json');
  const raw = readFileSync(manifestPath, 'utf8');
  return JSON.parse(raw) as PackManifest;
}

describe('M09 vertical slice content and helpers', () => {
  it('defines M09_MISSION metadata and 3 steps targeting W021, W022, W023 with distinct contextIds', () => {
    expect(M09_MISSION.id).toBe('M09');
    expect(M09_MISSION.sceneId).toBe('S03');
    expect(M09_MISSION.mechanic).toBe('G03');
    expect(M09_MISSION.rewardId).toBe('sticker-M09');

    expect(M09_MISSION.steps).toHaveLength(3);
    expect(M09_MISSION.steps.map((step) => step.wordId)).toEqual(['W021', 'W022', 'W023']);

    const contextIds = M09_MISSION.steps.map((step) => step.contextId);
    expect(new Set(contextIds).size).toBe(3);
  });

  it('selectOptionsForCount returns 2, 3, or 4 unique options and always includes correctOptionId', () => {
    const counts: ReadonlyArray<2 | 3 | 4> = [2, 3, 4];

    for (const step of M09_MISSION.steps) {
      for (const count of counts) {
        const selected = selectOptionsForCount(step, count);
        const ids = selected.map((option) => option.id);

        expect(selected).toHaveLength(count);
        expect(new Set(ids).size).toBe(count);
        expect(ids).toContain(step.correctOptionId);
      }
    }
  });

  it('getLevelOptionCount maps intro -> 2, basic -> 3, advanced -> 4', () => {
    const expectedByLevel: Record<LearnerLevel, 2 | 3 | 4> = {
      intro: 2,
      basic: 3,
      advanced: 4,
    };

    expect(getLevelOptionCount('intro')).toBe(expectedByLevel.intro);
    expect(getLevelOptionCount('basic')).toBe(expectedByLevel.basic);
    expect(getLevelOptionCount('advanced')).toBe(expectedByLevel.advanced);
  });

  it('references audioRelPath values that all exist in public/packs/v1/manifest.json assets', () => {
    const manifest = loadV1Manifest();
    const assetPaths = new Set(manifest.assets.map((asset) => asset.path));

    expect(manifest.version).toBe('v1');
    for (const step of M09_MISSION.steps) {
      const expectedPackPath = `/packs/${manifest.version}/${step.audioRelPath}`;
      expect(assetPaths.has(expectedPackPath)).toBe(true);
    }
  });
});
