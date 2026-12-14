import {
  MISSION_BY_ID,
  getLevelOptionCount,
  selectOptionsForCount,
  type MissionDef,
  type MissionOption,
  type MissionStepDef,
} from './mvpCatalog';

export type { MissionDef, MissionOption, MissionStepDef };
export { getLevelOptionCount, selectOptionsForCount };

export const M09_MISSION: MissionDef = MISSION_BY_ID.get('M09')!;
