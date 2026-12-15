import type {
  AttemptRecord,
  BackupDataPayload,
  CompletionRecord,
  LearnerLevel,
  MasteryRecord,
  MetadataRecord,
  PackRecord,
  PinParams,
  ProfileRecord,
  RewardRecord,
  RunRecord,
  SessionRecord,
  SettingsRecord,
  CommitAttemptOutcome,
  AssistanceKind,
  SkillKind,
} from '@/domain/types';
import {
  ENGINE_VERSION,
  SCHEMA_VERSION,
  computeAttemptId,
  evaluateAttemptIdempotency,
  validateProfile,
  validateSettingsBounds,
} from '@/domain/validation';
import {
  applyAttemptToMastery,
  selectDueReviews,
  type DueReviewCandidate,
} from '@/domain/learning/engine';

export const DB_NAME = 'little-english';

export const IDB_STORES = {
  profiles: 'profiles',
  settings: 'settings',
  packs: 'packs',
  sessions: 'sessions',
  runs: 'runs',
  attempts: 'attempts',
  mastery: 'mastery',
  completions: 'completions',
  rewards: 'rewards',
  metadata: 'metadata',
  schemaMigrations: 'schema_migrations',
} as const;

const PROFILE_SCOPED_STORES = [
  IDB_STORES.profiles,
  IDB_STORES.settings,
  IDB_STORES.sessions,
  IDB_STORES.runs,
  IDB_STORES.attempts,
  IDB_STORES.mastery,
  IDB_STORES.completions,
  IDB_STORES.rewards,
] as const;

function reqPromise<T>(req: IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error ?? new Error('IndexedDB request failed'));
  });
}

function txDone(tx: IDBTransaction): Promise<void> {
  return new Promise((resolve, reject) => {
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error ?? new Error('IndexedDB transaction failed'));
    tx.onabort = () => reject(tx.error ?? new Error('IndexedDB transaction aborted'));
  });
}

export class AppIdbRepository {
  private readonly factory?: IDBFactory;
  private readonly dbName: string;

  constructor(factory?: IDBFactory, dbName = DB_NAME) {
    this.factory = factory;
    this.dbName = dbName;
  }

  private getFactory(): IDBFactory {
    const resolved = this.factory ?? globalThis.indexedDB;
    if (!resolved) {
      throw new Error('IndexedDB unavailable');
    }
    return resolved;
  }

  open(targetVersion = SCHEMA_VERSION): Promise<IDBDatabase> {
    const factory = this.getFactory();
    return new Promise((resolve, reject) => {
      const req = factory.open(this.dbName, targetVersion);
      req.onupgradeneeded = (event) => {
        const db = req.result;
        const oldVersion = event.oldVersion;

        if (oldVersion < 1) {
          if (!db.objectStoreNames.contains(IDB_STORES.profiles)) {
            db.createObjectStore(IDB_STORES.profiles, { keyPath: 'id' });
          }
          if (!db.objectStoreNames.contains(IDB_STORES.settings)) {
            db.createObjectStore(IDB_STORES.settings, { keyPath: 'profileId' });
          }
          if (!db.objectStoreNames.contains(IDB_STORES.packs)) {
            db.createObjectStore(IDB_STORES.packs, { keyPath: 'version' });
          }
          if (!db.objectStoreNames.contains(IDB_STORES.sessions)) {
            const s = db.createObjectStore(IDB_STORES.sessions, { keyPath: 'id' });
            s.createIndex('by_profile_started', ['profileId', 'startedAt'], { unique: false });
          }
          if (!db.objectStoreNames.contains(IDB_STORES.runs)) {
            const r = db.createObjectStore(IDB_STORES.runs, { keyPath: 'id' });
            r.createIndex('by_profile_status', ['profileId', 'status'], { unique: false });
            r.createIndex('by_profile_mission', ['profileId', 'missionId'], { unique: false });
          }
          if (!db.objectStoreNames.contains(IDB_STORES.attempts)) {
            const a = db.createObjectStore(IDB_STORES.attempts, { keyPath: 'id' });
            a.createIndex('by_profile_word_skill', ['profileId', 'wordId', 'skill'], { unique: false });
            a.createIndex('by_profile_day', ['profileId', 'localDay'], { unique: false });
            a.createIndex('by_run', 'runId', { unique: false });
          }
          if (!db.objectStoreNames.contains(IDB_STORES.mastery)) {
            const m = db.createObjectStore(IDB_STORES.mastery, { keyPath: ['profileId', 'wordId', 'skill'] });
            m.createIndex('by_profile_due', ['profileId', 'dueDay'], { unique: false });
          }
          if (!db.objectStoreNames.contains(IDB_STORES.completions)) {
            db.createObjectStore(IDB_STORES.completions, { keyPath: ['profileId', 'missionId'] });
          }
          if (!db.objectStoreNames.contains(IDB_STORES.rewards)) {
            db.createObjectStore(IDB_STORES.rewards, { keyPath: ['profileId', 'rewardId'] });
          }
          if (!db.objectStoreNames.contains(IDB_STORES.metadata)) {
            db.createObjectStore(IDB_STORES.metadata, { keyPath: 'key' });
          }
        }

        if (oldVersion < 2 && targetVersion >= 2) {
          if (!db.objectStoreNames.contains(IDB_STORES.schemaMigrations)) {
            db.createObjectStore(IDB_STORES.schemaMigrations, { keyPath: 'version' });
          }
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error ?? new Error('Failed to open IndexedDB'));
    });
  }

  private async openCurrent(): Promise<IDBDatabase> {
    try {
      return await this.open(SCHEMA_VERSION);
    } catch {
      const factory = this.getFactory();
      return new Promise((resolve, reject) => {
        const req = factory.open(this.dbName);
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => reject(req.error ?? new Error('Failed to open existing IndexedDB'));
      });
    }
  }

  async createProfileWithSettings(params: {
    profile: ProfileRecord;
    settings: SettingsRecord;
  }): Promise<void> {
    if (!validateProfile(params.profile)) {
      throw new Error('Perfil inválido');
    }
    if (params.settings.profileId !== params.profile.id || !validateSettingsBounds(params.settings)) {
      throw new Error('Configurações inválidas para o perfil');
    }
    const db = await this.openCurrent();
    try {
      const tx = db.transaction([IDB_STORES.profiles, IDB_STORES.settings, IDB_STORES.metadata], 'readwrite');
      const existing = (await reqPromise(tx.objectStore(IDB_STORES.profiles).getAll())) as ProfileRecord[];
      if (existing.length > 0) {
        tx.abort();
        throw new Error('MVP permite apenas um perfil local por instalação');
      }
      tx.objectStore(IDB_STORES.profiles).put(params.profile);
      tx.objectStore(IDB_STORES.settings).put(params.settings);
      tx.objectStore(IDB_STORES.metadata).put({ key: 'schemaVersion', value: db.version } satisfies MetadataRecord);
      tx.objectStore(IDB_STORES.metadata).put({ key: 'engineVersion', value: ENGINE_VERSION } satisfies MetadataRecord);
      await txDone(tx);
    } finally {
      db.close();
    }
  }

  async getPrimaryProfile(): Promise<{ profile: ProfileRecord; settings: SettingsRecord } | null> {
    const db = await this.openCurrent();
    try {
      const tx = db.transaction([IDB_STORES.profiles, IDB_STORES.settings], 'readonly');
      const profiles = (await reqPromise(tx.objectStore(IDB_STORES.profiles).getAll())) as ProfileRecord[];
      if (profiles.length === 0) return null;
      const profile = profiles[0];
      const settings = (await reqPromise(tx.objectStore(IDB_STORES.settings).get(profile.id))) as
        | SettingsRecord
        | undefined;
      if (!settings) return null;
      return { profile, settings };
    } finally {
      db.close();
    }
  }

  async updateSettingsAndLevel(params: {
    profileId: string;
    level?: LearnerLevel;
    nickname?: string;
    avatarId?: string;
    settingsPatch: Partial<
      Pick<SettingsRecord, 'voiceVolume' | 'musicVolume' | 'sfxVolume' | 'reducedMotion' | 'support' | 'sessionMinutes' | 'timezone'>
    >;
  }): Promise<{ profile: ProfileRecord; settings: SettingsRecord }> {
    const db = await this.openCurrent();
    try {
      const tx = db.transaction([IDB_STORES.profiles, IDB_STORES.settings], 'readwrite');
      const profStore = tx.objectStore(IDB_STORES.profiles);
      const setStore = tx.objectStore(IDB_STORES.settings);
      const profile = (await reqPromise(profStore.get(params.profileId))) as ProfileRecord | undefined;
      const settings = (await reqPromise(setStore.get(params.profileId))) as SettingsRecord | undefined;
      if (!profile || !settings) {
        tx.abort();
        throw new Error('Perfil não encontrado');
      }

      const nextProfile: ProfileRecord = {
        ...profile,
        level: params.level ?? profile.level,
        nickname: params.nickname !== undefined ? (params.nickname.trim() || undefined) : profile.nickname,
        avatarId: params.avatarId ?? profile.avatarId,
      };
      if (!validateProfile(nextProfile)) {
        tx.abort();
        throw new Error('Dados do perfil inválidos');
      }

      const nextSettings: SettingsRecord = {
        ...settings,
        ...params.settingsPatch,
        updatedAt: new Date().toISOString(),
      };
      if (!validateSettingsBounds(nextSettings)) {
        tx.abort();
        throw new Error('Limites de configuração inválidos');
      }

      profStore.put(nextProfile);
      setStore.put(nextSettings);
      await txDone(tx);
      return { profile: nextProfile, settings: nextSettings };
    } finally {
      db.close();
    }
  }

  async getMetadata(key: MetadataRecord['key']): Promise<string | number | null> {
    const db = await this.openCurrent();
    try {
      const tx = db.transaction(IDB_STORES.metadata, 'readonly');
      const row = (await reqPromise(tx.objectStore(IDB_STORES.metadata).get(key))) as MetadataRecord | undefined;
      return row?.value ?? null;
    } finally {
      db.close();
    }
  }

  async setMetadata(key: MetadataRecord['key'], value: string | number): Promise<void> {
    const db = await this.openCurrent();
    try {
      const tx = db.transaction(IDB_STORES.metadata, 'readwrite');
      tx.objectStore(IDB_STORES.metadata).put({ key, value } satisfies MetadataRecord);
      await txDone(tx);
    } finally {
      db.close();
    }
  }

  async savePackRecord(record: PackRecord, options?: { activate?: boolean; stage?: boolean }): Promise<void> {
    const db = await this.openCurrent();
    try {
      const tx = db.transaction([IDB_STORES.packs, IDB_STORES.metadata], 'readwrite');
      tx.objectStore(IDB_STORES.packs).put(record);
      if (options?.activate && record.state === 'ready') {
        tx.objectStore(IDB_STORES.metadata).put({ key: 'activePack', value: record.version } satisfies MetadataRecord);
      }
      if (options?.stage && record.state === 'ready') {
        tx.objectStore(IDB_STORES.metadata).put({ key: 'stagedPack', value: record.version } satisfies MetadataRecord);
      }
      await txDone(tx);
    } finally {
      db.close();
    }
  }

  async getPackRecord(version: string): Promise<PackRecord | undefined> {
    const db = await this.openCurrent();
    try {
      const tx = db.transaction(IDB_STORES.packs, 'readonly');
      return (await reqPromise(tx.objectStore(IDB_STORES.packs).get(version))) as PackRecord | undefined;
    } finally {
      db.close();
    }
  }

  async startOrResumeSession(profileId: string, sessionId: string, nowIso: string): Promise<SessionRecord> {
    const db = await this.openCurrent();
    try {
      const tx = db.transaction([IDB_STORES.profiles, IDB_STORES.sessions], 'readwrite');
      const prof = (await reqPromise(tx.objectStore(IDB_STORES.profiles).get(profileId))) as ProfileRecord | undefined;
      if (!prof) {
        tx.abort();
        throw new Error('Perfil ausente para iniciar sessão');
      }
      const sessStore = tx.objectStore(IDB_STORES.sessions);
      const existing = (await reqPromise(sessStore.get(sessionId))) as SessionRecord | undefined;
      if (existing) {
        const resumed: SessionRecord = {
          ...existing,
          state: 'active',
          lastActiveAt: nowIso,
        };
        sessStore.put(resumed);
        await txDone(tx);
        return resumed;
      }
      const created: SessionRecord = {
        id: sessionId,
        profileId,
        startedAt: nowIso,
        lastActiveAt: nowIso,
        activeMs: 0,
        state: 'active',
      };
      sessStore.put(created);
      await txDone(tx);
      return created;
    } finally {
      db.close();
    }
  }

  async accumulateSessionActiveMs(sessionId: string, deltaMs: number, state: SessionRecord['state'], nowIso: string): Promise<SessionRecord | null> {
    if (deltaMs < 0 || !Number.isFinite(deltaMs)) {
      throw new Error('deltaMs inválido');
    }
    const db = await this.openCurrent();
    try {
      const tx = db.transaction(IDB_STORES.sessions, 'readwrite');
      const store = tx.objectStore(IDB_STORES.sessions);
      const existing = (await reqPromise(store.get(sessionId))) as SessionRecord | undefined;
      if (!existing) {
        tx.abort();
        return null;
      }
      const updated: SessionRecord = {
        ...existing,
        activeMs: existing.activeMs + Math.round(deltaMs),
        lastActiveAt: nowIso,
        state,
        endedAt: state === 'ended' ? nowIso : existing.endedAt,
      };
      store.put(updated);
      await txDone(tx);
      return updated;
    } finally {
      db.close();
    }
  }

  async getActiveRun(profileId: string): Promise<RunRecord | null> {
    const db = await this.openCurrent();
    try {
      const tx = db.transaction(IDB_STORES.runs, 'readonly');
      const index = tx.objectStore(IDB_STORES.runs).index('by_profile_status');
      const active = (await reqPromise(index.getAll([profileId, 'active']))) as RunRecord[];
      const paused = (await reqPromise(index.getAll([profileId, 'paused']))) as RunRecord[];
      return active[0] ?? paused[0] ?? null;
    } finally {
      db.close();
    }
  }

  async startRun(params: {
    id: string;
    profileId: string;
    missionId: string;
    packVersion: string;
    sessionId: string;
    seed: number;
    nowIso: string;
  }): Promise<RunRecord> {
    const db = await this.openCurrent();
    try {
      const tx = db.transaction([IDB_STORES.profiles, IDB_STORES.sessions, IDB_STORES.runs], 'readwrite');
      const prof = (await reqPromise(tx.objectStore(IDB_STORES.profiles).get(params.profileId))) as ProfileRecord | undefined;
      const sess = (await reqPromise(tx.objectStore(IDB_STORES.sessions).get(params.sessionId))) as SessionRecord | undefined;
      if (!prof || !sess || sess.profileId !== params.profileId) {
        tx.abort();
        throw new Error('FK inválida para iniciar run');
      }
      const runsStore = tx.objectStore(IDB_STORES.runs);
      const existingById = (await reqPromise(runsStore.get(params.id))) as RunRecord | undefined;
      if (existingById) {
        await txDone(tx);
        return existingById;
      }
      const index = runsStore.index('by_profile_status');
      const existingActive = (await reqPromise(index.getAll([params.profileId, 'active']))) as RunRecord[];
      const existingPaused = (await reqPromise(index.getAll([params.profileId, 'paused']))) as RunRecord[];
      const currentOpen = existingActive[0] ?? existingPaused[0];
      if (currentOpen) {
        await txDone(tx);
        return currentOpen;
      }
      const created: RunRecord = {
        id: params.id,
        profileId: params.profileId,
        missionId: params.missionId,
        packVersion: params.packVersion,
        sessionId: params.sessionId,
        stepIndex: 0,
        nextAttemptOrdinal: 1,
        status: 'active',
        seed: params.seed,
        updatedAt: params.nowIso,
      };
      runsStore.put(created);
      await txDone(tx);
      return created;
    } finally {
      db.close();
    }
  }

  async setRunStatus(runId: string, status: RunRecord['status'], nowIso: string): Promise<RunRecord | null> {
    const db = await this.openCurrent();
    try {
      const tx = db.transaction(IDB_STORES.runs, 'readwrite');
      const store = tx.objectStore(IDB_STORES.runs);
      const run = (await reqPromise(store.get(runId))) as RunRecord | undefined;
      if (!run) {
        tx.abort();
        return null;
      }
      const updated: RunRecord = { ...run, status, updatedAt: nowIso };
      store.put(updated);
      await txDone(tx);
      return updated;
    } finally {
      db.close();
    }
  }

  async commitAttemptAtomic(params: {
    runId: string;
    itemId: string;
    wordId: string;
    skill: SkillKind;
    contextId?: string;
    ordinal: number;
    selectedOptionId: string;
    correct: boolean;
    assistance: AssistanceKind;
    firstAttempt: boolean;
    activeMs: number;
    localDay: string;
    nowIso: string;
    totalSteps: number;
    rewardId?: string;
  }): Promise<CommitAttemptOutcome> {
    const db = await this.openCurrent();
    try {
      const tx = db.transaction(
        [
          IDB_STORES.runs,
          IDB_STORES.sessions,
          IDB_STORES.attempts,
          IDB_STORES.mastery,
          IDB_STORES.completions,
          IDB_STORES.rewards,
        ],
        'readwrite'
      );
      const runsStore = tx.objectStore(IDB_STORES.runs);
      const attemptsStore = tx.objectStore(IDB_STORES.attempts);
      const masteryStore = tx.objectStore(IDB_STORES.mastery);
      const completionsStore = tx.objectStore(IDB_STORES.completions);
      const rewardsStore = tx.objectStore(IDB_STORES.rewards);

      const run = (await reqPromise(runsStore.get(params.runId))) as RunRecord | undefined;
      if (!run) {
        tx.abort();
        return { status: 'conflict', reason: `Run ${params.runId} não encontrada` };
      }

      const attemptId = computeAttemptId(params.runId, params.itemId, params.ordinal);
      const existing = (await reqPromise(attemptsStore.get(attemptId))) as AttemptRecord | undefined;
      const candidate: AttemptRecord = {
        id: attemptId,
        profileId: run.profileId,
        runId: run.id,
        sessionId: run.sessionId,
        itemId: params.itemId,
        wordId: params.wordId,
        skill: params.skill,
        selectedOptionId: params.selectedOptionId,
        correct: params.correct,
        assistance: params.assistance,
        firstAttempt: params.firstAttempt,
        occurredAt: params.nowIso,
        localDay: params.localDay,
        activeMs: Math.max(0, Math.round(params.activeMs)),
        engineVersion: ENGINE_VERSION,
      };

      const idem = evaluateAttemptIdempotency(existing, candidate);
      if (idem === 'idempotent' && existing) {
        await txDone(tx);
        return { status: 'idempotent', attempt: existing, run };
      }
      if (idem === 'conflict') {
        tx.abort();
        return { status: 'conflict', reason: `Conflito de payload para tentativa ${attemptId}` };
      }
      if (params.ordinal !== run.nextAttemptOrdinal) {
        tx.abort();
        return {
          status: 'conflict',
          reason: `Ordinal esperado ${run.nextAttemptOrdinal}, recebido ${params.ordinal}`,
        };
      }

      const nextStep = params.correct ? Math.min(params.totalSteps, run.stepIndex + 1) : run.stepIndex;
      const isCompleted = nextStep >= params.totalSteps;
      const updatedRun: RunRecord = {
        ...run,
        stepIndex: nextStep,
        nextAttemptOrdinal: run.nextAttemptOrdinal + 1,
        status: isCompleted ? 'completed' : 'active',
        updatedAt: params.nowIso,
      };

      const existingMastery = (await reqPromise(
        masteryStore.get([run.profileId, params.wordId, params.skill])
      )) as MasteryRecord | undefined;
      const transition = applyAttemptToMastery(existingMastery, {
        id: candidate.id,
        profileId: candidate.profileId,
        wordId: candidate.wordId,
        skill: candidate.skill,
        contextId: params.contextId ?? run.missionId,
        correct: candidate.correct,
        assistance: candidate.assistance,
        firstAttempt: candidate.firstAttempt,
        localDay: candidate.localDay,
        occurredAt: candidate.occurredAt,
      });

      attemptsStore.put(candidate);
      runsStore.put(updatedRun);
      masteryStore.put(transition.mastery);

      let completion: CompletionRecord | undefined;
      let reward: RewardRecord | undefined;
      if (isCompleted) {
        const existingComp = (await reqPromise(
          completionsStore.get([run.profileId, run.missionId])
        )) as CompletionRecord | undefined;
        if (!existingComp) {
          completion = {
            profileId: run.profileId,
            missionId: run.missionId,
            completedAt: params.nowIso,
            firstRunId: run.id,
            packVersion: run.packVersion,
          };
          completionsStore.put(completion);
        } else {
          completion = existingComp;
        }
        if (params.rewardId) {
          const existingReward = (await reqPromise(
            rewardsStore.get([run.profileId, params.rewardId])
          )) as RewardRecord | undefined;
          if (!existingReward) {
            reward = {
              profileId: run.profileId,
              rewardId: params.rewardId,
              sourceMissionId: run.missionId,
              earnedAt: params.nowIso,
              equipped: false,
            };
            rewardsStore.put(reward);
          } else {
            reward = existingReward;
          }
        }
      }

      await txDone(tx);
      return { status: 'committed', attempt: candidate, run: updatedRun, completion, reward };
    } finally {
      db.close();
    }
  }

  // A short practice has its own completed run and never creates a mission reward.
  // The attempt, mastery and optional story checkpoint share one transaction.
  async recordPracticeAtomic(params: {
    id: string; profileId: string; sessionId: string; itemId: string; wordId: string;
    skill: SkillKind; contextId: string; selectedOptionId: string; correct: boolean;
    assistance: AssistanceKind; firstAttempt: boolean; localDay: string; nowIso: string;
    checkpoint?: string;
  }): Promise<void> {
    const db = await this.openCurrent();
    try {
      const tx = db.transaction([IDB_STORES.profiles, IDB_STORES.sessions, IDB_STORES.runs,
        IDB_STORES.attempts, IDB_STORES.mastery, IDB_STORES.metadata], 'readwrite');
      const profile = await reqPromise(tx.objectStore(IDB_STORES.profiles).get(params.profileId));
      const session = (await reqPromise(tx.objectStore(IDB_STORES.sessions).get(params.sessionId))) as SessionRecord | undefined;
      if (!profile || session?.profileId !== params.profileId) {
        tx.abort();
        throw new Error('Perfil ou sessão inválida');
      }
      const runs = tx.objectStore(IDB_STORES.runs);
      if (await reqPromise(runs.get(params.id))) {
        await txDone(tx);
        return;
      }
      const masteryStore = tx.objectStore(IDB_STORES.mastery);
      const previous = (await reqPromise(masteryStore.get([params.profileId, params.wordId, params.skill]))) as MasteryRecord | undefined;
      const attempt: AttemptRecord = {
        id: computeAttemptId(params.id, params.itemId, 1), profileId: params.profileId,
        runId: params.id, sessionId: params.sessionId, itemId: params.itemId,
        wordId: params.wordId, skill: params.skill, selectedOptionId: params.selectedOptionId,
        correct: params.correct, assistance: params.assistance, firstAttempt: params.firstAttempt,
        occurredAt: params.nowIso, localDay: params.localDay, activeMs: 0, engineVersion: ENGINE_VERSION,
      };
      const transition = applyAttemptToMastery(previous, {
        ...attempt, contextId: params.contextId,
      });
      runs.put({ id: params.id, profileId: params.profileId, sessionId: params.sessionId,
        missionId: 'practice', packVersion: 'v1', stepIndex: 1, nextAttemptOrdinal: 2,
        status: 'completed', seed: 0, updatedAt: params.nowIso } satisfies RunRecord);
      tx.objectStore(IDB_STORES.attempts).put(attempt);
      masteryStore.put(transition.mastery);
      if (params.checkpoint !== undefined) {
        tx.objectStore(IDB_STORES.metadata).put({ key: 'cityAdventure', value: params.checkpoint } satisfies MetadataRecord);
      }
      await txDone(tx);
    } finally {
      db.close();
    }
  }

  async listDue(
    profileId: string,
    localDay: string,
    maxItems = 8,
    availableContextsByWord?: ReadonlyMap<string, readonly string[]>
  ): Promise<DueReviewCandidate[]> {
    const db = await this.openCurrent();
    try {
      const tx = db.transaction(IDB_STORES.mastery, 'readonly');
      const all = (await reqPromise(tx.objectStore(IDB_STORES.mastery).getAll())) as MasteryRecord[];
      const forProfile = all.filter((m) => m.profileId === profileId);
      return selectDueReviews(forProfile, localDay, maxItems, availableContextsByWord);
    } finally {
      db.close();
    }
  }

  async toggleRewardEquipped(profileId: string, rewardId: string): Promise<RewardRecord | null> {
    const db = await this.openCurrent();
    try {
      const tx = db.transaction(IDB_STORES.rewards, 'readwrite');
      const store = tx.objectStore(IDB_STORES.rewards);
      const existing = (await reqPromise(store.get([profileId, rewardId]))) as RewardRecord | undefined;
      if (!existing) {
        tx.abort();
        return null;
      }
      const updated: RewardRecord = { ...existing, equipped: !existing.equipped };
      store.put(updated);
      await txDone(tx);
      return updated;
    } finally {
      db.close();
    }
  }

  async simulateAbortedTransaction(runId: string, itemId: string): Promise<boolean> {
    const db = await this.openCurrent();
    try {
      const tx = db.transaction([IDB_STORES.runs, IDB_STORES.attempts], 'readwrite');
      tx.objectStore(IDB_STORES.attempts).put({
        id: `${runId}:${itemId}:999`,
        profileId: 'aborted',
        runId,
        sessionId: 'aborted',
        itemId,
        wordId: 'W001',
        skill: 'listening',
        selectedOptionId: 'x',
        correct: false,
        assistance: 'none',
        firstAttempt: true,
        occurredAt: new Date().toISOString(),
        localDay: '2026-12-14',
        activeMs: 0,
        engineVersion: ENGINE_VERSION,
      } satisfies AttemptRecord);
      tx.abort();
      try {
        await txDone(tx);
        return false;
      } catch {
        return true;
      }
    } finally {
      db.close();
    }
  }

  async getExistingPinCredentials(): Promise<{ pinHash: string; pinSalt: string; pinParams: PinParams } | null> {
    const primary = await this.getPrimaryProfile();
    if (!primary) return null;
    return {
      pinHash: primary.settings.pinHash,
      pinSalt: primary.settings.pinSalt,
      pinParams: primary.settings.pinParams,
    };
  }

  async readExportSnapshot(): Promise<{
    profile: ProfileRecord;
    settings: SettingsRecord;
    sessions: SessionRecord[];
    runs: RunRecord[];
    attempts: AttemptRecord[];
    mastery: MasteryRecord[];
    completions: CompletionRecord[];
    rewards: RewardRecord[];
    metadata: MetadataRecord[];
  } | null> {
    const db = await this.openCurrent();
    try {
      const tx = db.transaction(
        [
          IDB_STORES.profiles,
          IDB_STORES.settings,
          IDB_STORES.sessions,
          IDB_STORES.runs,
          IDB_STORES.attempts,
          IDB_STORES.mastery,
          IDB_STORES.completions,
          IDB_STORES.rewards,
          IDB_STORES.metadata,
        ],
        'readonly'
      );
      const profiles = (await reqPromise(tx.objectStore(IDB_STORES.profiles).getAll())) as ProfileRecord[];
      if (profiles.length === 0) return null;
      const profile = profiles[0];
      const settings = (await reqPromise(tx.objectStore(IDB_STORES.settings).get(profile.id))) as
        | SettingsRecord
        | undefined;
      if (!settings) return null;

      return {
        profile,
        settings,
        sessions: (await reqPromise(tx.objectStore(IDB_STORES.sessions).getAll())) as SessionRecord[],
        runs: (await reqPromise(tx.objectStore(IDB_STORES.runs).getAll())) as RunRecord[],
        attempts: (await reqPromise(tx.objectStore(IDB_STORES.attempts).getAll())) as AttemptRecord[],
        mastery: (await reqPromise(tx.objectStore(IDB_STORES.mastery).getAll())) as MasteryRecord[],
        completions: (await reqPromise(tx.objectStore(IDB_STORES.completions).getAll())) as CompletionRecord[],
        rewards: (await reqPromise(tx.objectStore(IDB_STORES.rewards).getAll())) as RewardRecord[],
        metadata: (await reqPromise(tx.objectStore(IDB_STORES.metadata).getAll())) as MetadataRecord[],
      };
    } finally {
      db.close();
    }
  }

  async replaceAllFromBackupAtomic(
    data: BackupDataPayload,
    devicePin: { pinHash: string; pinSalt: string; pinParams: PinParams }
  ): Promise<void> {
    const db = await this.openCurrent();
    try {
      const tx = db.transaction([...PROFILE_SCOPED_STORES, IDB_STORES.metadata], 'readwrite');
      for (const storeName of PROFILE_SCOPED_STORES) {
        tx.objectStore(storeName).clear();
      }
      tx.objectStore(IDB_STORES.profiles).put(data.profile);
      tx.objectStore(IDB_STORES.settings).put({
        ...data.settings,
        pinHash: devicePin.pinHash,
        pinSalt: devicePin.pinSalt,
        pinParams: devicePin.pinParams,
      } satisfies SettingsRecord);
      for (const s of data.sessions) tx.objectStore(IDB_STORES.sessions).put(s);
      for (const r of data.runs) tx.objectStore(IDB_STORES.runs).put(r);
      for (const a of data.attempts) tx.objectStore(IDB_STORES.attempts).put(a);
      for (const m of data.mastery) tx.objectStore(IDB_STORES.mastery).put(m);
      for (const c of data.completions) tx.objectStore(IDB_STORES.completions).put(c);
      for (const rw of data.rewards) tx.objectStore(IDB_STORES.rewards).put(rw);
      for (const key of ['schoolWords', 'gardenCompletions', 'cityAdventure', 'lastBackupAt']) {
        tx.objectStore(IDB_STORES.metadata).delete(key);
      }
      for (const md of data.metadata) {
        if (md.key !== 'activePack' && md.key !== 'stagedPack') {
          tx.objectStore(IDB_STORES.metadata).put(md);
        }
      }
      await txDone(tx);
    } finally {
      db.close();
    }
  }

  async deleteProfileAtomic(): Promise<void> {
    const db = await this.openCurrent();
    try {
      const tx = db.transaction([...PROFILE_SCOPED_STORES, IDB_STORES.metadata], 'readwrite');
      for (const storeName of PROFILE_SCOPED_STORES) {
        tx.objectStore(storeName).clear();
      }
      for (const key of ['schoolWords', 'gardenCompletions', 'cityAdventure', 'lastBackupAt']) {
        tx.objectStore(IDB_STORES.metadata).delete(key);
      }
      await txDone(tx);
    } finally {
      db.close();
    }
  }

  async upgradeV1ToV2Fixture(): Promise<{
    schemaVersion: number;
    preservedProfiles: number;
    preservedRuns: number;
    preservedAttempts: number;
  }> {
    const db = await this.open(2);
    try {
      const tx = db.transaction(
        [IDB_STORES.profiles, IDB_STORES.runs, IDB_STORES.attempts, IDB_STORES.schemaMigrations, IDB_STORES.metadata],
        'readwrite'
      );
      const profiles = (await reqPromise(tx.objectStore(IDB_STORES.profiles).getAll())) as ProfileRecord[];
      const runs = (await reqPromise(tx.objectStore(IDB_STORES.runs).getAll())) as RunRecord[];
      const attempts = (await reqPromise(tx.objectStore(IDB_STORES.attempts).getAll())) as AttemptRecord[];
      const record = {
        version: 2,
        migratedAt: new Date().toISOString(),
        preservedProfiles: profiles.length,
        preservedRuns: runs.length,
        preservedAttempts: attempts.length,
      };
      tx.objectStore(IDB_STORES.schemaMigrations).put(record);
      tx.objectStore(IDB_STORES.metadata).put({ key: 'schemaVersion', value: 2 } satisfies MetadataRecord);
      await txDone(tx);
      return {
        schemaVersion: 2,
        preservedProfiles: profiles.length,
        preservedRuns: runs.length,
        preservedAttempts: attempts.length,
      };
    } finally {
      db.close();
    }
  }
}
