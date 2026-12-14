import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  MISSION_BY_ID,
  MVP_MISSIONS,
  MVP_SCENES,
  MVP_WORDS,
  REVIEW_TEMPLATE_BY_WORD,
  REVIEW_TEMPLATES,
  WORD_BY_ID,
  getLevelOptionCount,
  selectOptionsForCount,
  type MechanicId,
  type SceneId,
} from '@/content/mvpCatalog';
import type { LearnerLevel, PackAssetEntry, PackManifest, SkillKind } from '@/domain/types';
import {
  buildShuffledTokenPool,
  getMechanicBehavior,
  isOrderedSequenceCorrect,
  type MechanicKey,
} from '@/game/mechanics/mechanicMeta';

function loadV1Manifest(): PackManifest {
  const manifestPath = resolve(__dirname, '../../public/packs/v1/manifest.json');
  const raw = readFileSync(manifestPath, 'utf8');
  return JSON.parse(raw) as PackManifest;
}

const EXPECTED_WORD_IDS = Array.from({ length: 50 }, (_, idx) => `W${String(idx + 1).padStart(3, '0')}`);
const EXPECTED_SCENE_IDS: readonly SceneId[] = ['S01', 'S02', 'S03', 'S04', 'S05'];
const EXPECTED_MISSION_IDS = Array.from({ length: 20 }, (_, idx) => `M${String(idx + 1).padStart(2, '0')}`);
const EXPECTED_MECHANICS: readonly MechanicKey[] = ['G01', 'G02', 'G03', 'G04', 'G05'];
const VALID_SKILLS: ReadonlySet<SkillKind> = new Set(['listening', 'reading', 'recall']);

describe('MVP catalog structural integrity (T-CONT01)', () => {
  it('defines exactly 50 unique words W001..W050 with valid scene references and lookup map', () => {
    expect(MVP_WORDS).toHaveLength(50);

    const wordIds = MVP_WORDS.map((word) => word.id);
    expect(new Set(wordIds).size).toBe(50);
    expect(wordIds).toEqual(EXPECTED_WORD_IDS);
    expect(WORD_BY_ID.size).toBe(50);

    const sceneIdSet = new Set<SceneId>(EXPECTED_SCENE_IDS);
    for (const word of MVP_WORDS) {
      expect(word.lemma.trim().length).toBeGreaterThan(0);
      expect(word.glossPt.trim().length).toBeGreaterThan(0);
      expect(sceneIdSet.has(word.sceneId)).toBe(true);
      expect(word.audioRelPath).toBe(`audio/voice-${word.id.toLowerCase()}.mp3`);
      expect(WORD_BY_ID.get(word.id)).toEqual(word);
    }
  });

  it('defines 5 unique scenes S01..S05', () => {
    expect(MVP_SCENES).toHaveLength(5);
    expect(MVP_SCENES.map((scene) => scene.id)).toEqual(EXPECTED_SCENE_IDS);

    for (const scene of MVP_SCENES) {
      expect(scene.titleEn.trim().length).toBeGreaterThan(0);
      expect(scene.titlePt.trim().length).toBeGreaterThan(0);
      expect(scene.bgRelPath.startsWith('backgrounds/')).toBe(true);
    }
  });

  it('defines 20 missions M01..M20 with 4 per scene, 3 steps each (60 steps), covering G01..G05 and all 50 words', () => {
    expect(MVP_MISSIONS).toHaveLength(20);
    expect(MVP_MISSIONS.map((mission) => mission.id)).toEqual(EXPECTED_MISSION_IDS);
    expect(MISSION_BY_ID.size).toBe(20);

    const missionsPerScene = new Map<SceneId, number>(EXPECTED_SCENE_IDS.map((id) => [id, 0]));
    const coveredMechanics = new Set<MechanicId>();
    const coveredWordIds = new Set<string>();
    const allStepIds: string[] = [];

    for (const mission of MVP_MISSIONS) {
      expect(MISSION_BY_ID.get(mission.id)).toEqual(mission);
      expect(mission.titleEn.trim().length).toBeGreaterThan(0);
      expect(mission.titlePt.trim().length).toBeGreaterThan(0);
      expect(mission.rewardId).toBe(`sticker-${mission.id}`);
      expect(mission.rewardLabelPt.trim().length).toBeGreaterThan(0);

      missionsPerScene.set(mission.sceneId, (missionsPerScene.get(mission.sceneId) ?? 0) + 1);
      coveredMechanics.add(mission.mechanic);

      expect(mission.steps).toHaveLength(3);
      expect(mission.steps.map((step) => step.stepNumber)).toEqual([1, 2, 3]);

      for (const step of mission.steps) {
        allStepIds.push(step.id);
        expect(WORD_BY_ID.has(step.wordId)).toBe(true);
        expect(VALID_SKILLS.has(step.skill)).toBe(true);
        coveredWordIds.add(step.wordId);

        if (mission.mechanic === 'G04') {
          expect(step.orderedTokens).toBeDefined();
          expect(step.orderedTokens!.length).toBeGreaterThanOrEqual(2);
        }
        if (mission.mechanic === 'G05') {
          expect(step.storyCaptionEn?.trim().length).toBeGreaterThan(0);
        }
      }
    }

    for (const sceneId of EXPECTED_SCENE_IDS) {
      expect(missionsPerScene.get(sceneId)).toBe(4);
    }

    expect(allStepIds).toHaveLength(60);
    expect(new Set(allStepIds).size).toBe(60);

    expect(coveredMechanics).toEqual(new Set(EXPECTED_MECHANICS));
    expect(coveredWordIds).toEqual(new Set(EXPECTED_WORD_IDS));
  });

  it('validates step options, distinct contextIds, and level option selection helpers across all 60 steps', () => {
    const allStepContextIds: string[] = [];
    const levels: readonly LearnerLevel[] = ['intro', 'basic', 'advanced'];

    expect(getLevelOptionCount('intro')).toBe(2);
    expect(getLevelOptionCount('basic')).toBe(3);
    expect(getLevelOptionCount('advanced')).toBe(4);

    for (const mission of MVP_MISSIONS) {
      const missionContextIds = mission.steps.map((step) => step.contextId);
      expect(new Set(missionContextIds).size).toBe(3);

      for (const step of mission.steps) {
        allStepContextIds.push(step.contextId);

        expect(step.options).toHaveLength(4);
        const optionIds = step.options.map((opt) => opt.id);
        expect(new Set(optionIds).size).toBe(4);
        expect(optionIds).toContain(step.correctOptionId);

        for (const level of levels) {
          const count = getLevelOptionCount(level);
          const selected = selectOptionsForCount(step, count);
          const selectedIds = selected.map((opt) => opt.id);
          expect(selected).toHaveLength(count);
          expect(new Set(selectedIds).size).toBe(count);
          expect(selectedIds).toContain(step.correctOptionId);
        }
      }
    }

    expect(allStepContextIds).toHaveLength(60);
    expect(new Set(allStepContextIds).size).toBe(60);
  });
});

describe('Manifest asset and provenance integrity (T-ART01)', () => {
  it('ensures every scene bgRelPath, word audioRelPath, mission step audioRelPath, and review audioRelPath exists in manifest.json with valid provenanceId', () => {
    const manifest = loadV1Manifest();
    expect(manifest.version).toBe('v1');
    expect(manifest.schemaVersion).toBeGreaterThanOrEqual(1);
    expect(manifest.assets.length).toBeGreaterThan(0);

    const assetsByPath = new Map<string, PackAssetEntry>();
    const seenIds = new Set<string>();

    for (const asset of manifest.assets) {
      expect(asset.id.trim().length).toBeGreaterThan(0);
      expect(seenIds.has(asset.id)).toBe(false);
      seenIds.add(asset.id);
      expect(assetsByPath.has(asset.path)).toBe(false);
      expect(asset.provenanceId.trim().length).toBeGreaterThan(0);
      expect(asset.bytes).toBeGreaterThan(0);
      expect(asset.sha256).toMatch(/^[a-f0-9]{64}$/);
      assetsByPath.set(asset.path, asset);
    }

    for (const scene of MVP_SCENES) {
      const expectedPath = `/packs/${manifest.version}/${scene.bgRelPath}`;
      const asset = assetsByPath.get(expectedPath);
      expect(asset, `Missing background asset for scene ${scene.id}: ${expectedPath}`).toBeDefined();
      expect(asset!.mime).toBe('image/png');
      expect(asset!.provenanceId.trim().length).toBeGreaterThan(0);
    }

    for (const word of MVP_WORDS) {
      const expectedPath = `/packs/${manifest.version}/${word.audioRelPath}`;
      const asset = assetsByPath.get(expectedPath);
      expect(asset, `Missing audio asset for word ${word.id}: ${expectedPath}`).toBeDefined();
      expect(asset!.mime).toBe('audio/mpeg');
      expect(asset!.provenanceId.trim().length).toBeGreaterThan(0);
    }

    for (const mission of MVP_MISSIONS) {
      for (const step of mission.steps) {
        const expectedPath = `/packs/${manifest.version}/${step.audioRelPath}`;
        const asset = assetsByPath.get(expectedPath);
        expect(asset, `Missing audio asset for step ${step.id}: ${expectedPath}`).toBeDefined();
        expect(asset!.mime).toBe('audio/mpeg');
        expect(asset!.provenanceId.trim().length).toBeGreaterThan(0);
      }
    }

    for (const template of REVIEW_TEMPLATES) {
      const expectedPath = `/packs/${manifest.version}/${template.audioRelPath}`;
      const asset = assetsByPath.get(expectedPath);
      expect(asset, `Missing audio asset for review ${template.id}: ${expectedPath}`).toBeDefined();
      expect(asset!.mime).toBe('audio/mpeg');
      expect(asset!.provenanceId.trim().length).toBeGreaterThan(0);
    }
  });
});

describe('Review templates and consolidation reachability (T-CONT01)', () => {
  it('provides 50 review templates (W001..W050) with review-ctx-wxxx strictly distinct from mission step contexts', () => {
    expect(REVIEW_TEMPLATES).toHaveLength(50);
    expect(REVIEW_TEMPLATE_BY_WORD.size).toBe(50);

    const templateWordIds = REVIEW_TEMPLATES.map((template) => template.wordId);
    expect(new Set(templateWordIds).size).toBe(50);
    expect(templateWordIds).toEqual(EXPECTED_WORD_IDS);

    const templateContextIds = REVIEW_TEMPLATES.map((template) => template.contextId);
    expect(new Set(templateContextIds).size).toBe(50);

    const missionContextsByWord = new Map<string, Set<string>>();
    for (const mission of MVP_MISSIONS) {
      for (const step of mission.steps) {
        const existing = missionContextsByWord.get(step.wordId) ?? new Set<string>();
        existing.add(step.contextId);
        missionContextsByWord.set(step.wordId, existing);
      }
    }

    for (const wordId of EXPECTED_WORD_IDS) {
      const template = REVIEW_TEMPLATE_BY_WORD.get(wordId);
      expect(template).toBeDefined();
      expect(template!.id).toBe(`review-${wordId}`);
      expect(template!.contextId).toBe(`review-ctx-${wordId.toLowerCase()}`);
      expect(VALID_SKILLS.has(template!.skill)).toBe(true);

      expect(template!.options).toHaveLength(4);
      const optionIds = template!.options.map((opt) => opt.id);
      expect(new Set(optionIds).size).toBe(4);
      expect(optionIds).toContain(template!.correctOptionId);

      const missionContexts = missionContextsByWord.get(wordId);
      expect(missionContexts, `Word ${wordId} missing from mission steps`).toBeDefined();
      expect(missionContexts!.size).toBeGreaterThanOrEqual(1);
      expect(missionContexts!.has(template!.contextId)).toBe(false);

      // Mission step context(s) + review template context guarantees >= 2 distinct contexts for consolidation
      const combinedDistinctContexts = new Set([...missionContexts!, template!.contextId]);
      expect(combinedDistinctContexts.size).toBeGreaterThanOrEqual(2);
    }
  });
});

describe('mechanicMeta helpers across G01..G05', () => {
  it('getMechanicBehavior returns accurate behavior flags and metadata for G01..G05', () => {
    const expectedFlags: Record<
      MechanicKey,
      { usesSequenceBlocks: boolean; usesStoryCard: boolean; usesSceneHotspots: boolean }
    > = {
      G01: { usesSequenceBlocks: false, usesStoryCard: false, usesSceneHotspots: false },
      G02: { usesSequenceBlocks: false, usesStoryCard: false, usesSceneHotspots: true },
      G03: { usesSequenceBlocks: false, usesStoryCard: false, usesSceneHotspots: true },
      G04: { usesSequenceBlocks: true, usesStoryCard: false, usesSceneHotspots: false },
      G05: { usesSequenceBlocks: false, usesStoryCard: true, usesSceneHotspots: false },
    };

    for (const key of EXPECTED_MECHANICS) {
      const behavior = getMechanicBehavior(key);
      expect(behavior.id).toBe(key);
      expect(behavior.titlePt.trim().length).toBeGreaterThan(0);
      expect(behavior.promptHintPt.trim().length).toBeGreaterThan(0);
      expect(behavior.usesSequenceBlocks).toBe(expectedFlags[key].usesSequenceBlocks);
      expect(behavior.usesStoryCard).toBe(expectedFlags[key].usesStoryCard);
      expect(behavior.usesSceneHotspots).toBe(expectedFlags[key].usesSceneHotspots);
    }
  });

  it('buildShuffledTokenPool preserves tokens deterministically and avoids identity order when length >= 2', () => {
    expect(buildShuffledTokenPool([], 0)).toEqual([]);
    expect(buildShuffledTokenPool(['water'], 3)).toEqual(['water']);

    const twoTokens = ['the', 'box'];
    const twoPool = buildShuffledTokenPool(twoTokens, 0);
    expect(twoPool).toEqual(['box', 'the']);
    expect(twoTokens).toEqual(['the', 'box']);

    const threeTokens = ['open', 'the', 'door'];
    const shift1 = buildShuffledTokenPool(threeTokens, 0);
    const shift2 = buildShuffledTokenPool(threeTokens, 1);
    const shiftWrap = buildShuffledTokenPool(threeTokens, 2);

    expect(shift1).toEqual(['the', 'door', 'open']);
    expect(shift2).toEqual(['door', 'open', 'the']);
    expect(shiftWrap).toEqual(shift1);

    for (const mission of MVP_MISSIONS.filter((m) => m.mechanic === 'G04')) {
      for (const step of mission.steps) {
        const expected = step.orderedTokens!;
        for (let seed = 0; seed < 5; seed += 1) {
          const pool = buildShuffledTokenPool(expected, seed);
          expect(pool).toHaveLength(expected.length);
          expect([...pool].sort()).toEqual([...expected].sort());
          expect(isOrderedSequenceCorrect(pool, expected)).toBe(false);
        }
      }
    }
  });

  it('isOrderedSequenceCorrect validates exact length, token order, and token values', () => {
    const expected = ['open', 'the', 'door'];

    expect(isOrderedSequenceCorrect(['open', 'the', 'door'], expected)).toBe(true);
    expect(isOrderedSequenceCorrect([], [])).toBe(true);
    expect(isOrderedSequenceCorrect(['water'], ['water'])).toBe(true);

    expect(isOrderedSequenceCorrect(['open', 'the'], expected)).toBe(false);
    expect(isOrderedSequenceCorrect(['open', 'the', 'door', 'now'], expected)).toBe(false);
    expect(isOrderedSequenceCorrect(['the', 'open', 'door'], expected)).toBe(false);
    expect(isOrderedSequenceCorrect(['open', 'the', 'window'], expected)).toBe(false);
  });
});
