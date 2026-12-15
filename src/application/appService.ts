import { AppAudioAdapter } from '@/adapters/audio';
import { AppIdbRepository } from '@/adapters/idb';
import { DomesticPinGate, derivePinHash } from '@/adapters/pinCrypto';
import {
  activateStagedPackAtBoundary,
  downloadAndVerifyPack,
  verifyPackIntegrity,
} from '@/adapters/packCache';
import { exportBackupEnvelope, importBackupValidated, parseAndValidateBackup } from '@/adapters/backup';
import {
  MISSION_BY_ID,
  REVIEW_TEMPLATE_BY_WORD,
  type ReviewTemplate,
} from '@/content/mvpCatalog';
import { GARDEN_REVIEW_TEMPLATES } from '@/content/gardenCatalog';
import { toLocalCalendarDay } from '@/domain/learning/clock';
import {
  computeParentDashboardMetrics,
  type ParentDashboardMetrics,
} from '@/domain/learning/dashboard';
import type { DueReviewCandidate } from '@/domain/learning/engine';
import type {
  AssistanceKind,
  BackupPreview,
  CommitAttemptOutcome,
  LearnerLevel,
  PackVerificationResult,
  ProfileRecord,
  RunRecord,
  SchoolWordRecord,
  SessionRecord,
  SettingsRecord,
} from '@/domain/types';

export interface AppBootState {
  profile: ProfileRecord | null;
  settings: SettingsRecord | null;
  pack: PackVerificationResult;
  activeRun: RunRecord | null;
  activeSession: SessionRecord | null;
  persistentStorage: boolean | null;
}

const pinGateSingleton = new DomesticPinGate();

export class AppApplicationService {
  readonly repo = new AppIdbRepository();
  readonly audio = new AppAudioAdapter();
  readonly pinGate = pinGateSingleton;
  private inFlightAttempt = false;

  async bootstrap(): Promise<AppBootState> {
    let persistentStorage: boolean | null = null;
    if (typeof navigator !== 'undefined' && navigator.storage) {
      if (navigator.storage.persist) {
        await navigator.storage.persist().catch(() => false);
      }
      if (navigator.storage.persisted) {
        persistentStorage = await navigator.storage.persisted().catch(() => null);
      }
    }

    const primary = await this.repo.getPrimaryProfile();
    const pack = await verifyPackIntegrity(this.repo);

    if (!primary) {
      return {
        profile: null,
        settings: null,
        pack,
        activeRun: null,
        activeSession: null,
        persistentStorage,
      };
    }

    const activeRun = await this.repo.getActiveRun(primary.profile.id);
    const nowIso = new Date().toISOString();
    const sessionId = activeRun?.sessionId ?? `sess-${new Date().toISOString().slice(0, 10)}`;
    const activeSession = await this.repo.startOrResumeSession(primary.profile.id, sessionId, nowIso);

    return {
      profile: primary.profile,
      settings: primary.settings,
      pack,
      activeRun,
      activeSession,
      persistentStorage,
    };
  }

  async completeOnboarding(params: {
    nickname?: string;
    avatarId: string;
    level: LearnerLevel;
    pin: string;
  }): Promise<AppBootState> {
    const nowIso = new Date().toISOString();
    const profileId = crypto.randomUUID();
    const creds = await derivePinHash(params.pin);
    const timezone = Intl.DateTimeFormat().resolvedOptions().timeZone || 'America/Sao_Paulo';

    await this.repo.createProfileWithSettings({
      profile: {
        id: profileId,
        nickname: params.nickname?.trim() || undefined,
        avatarId: params.avatarId,
        createdAt: nowIso,
        level: params.level,
      },
      settings: {
        profileId,
        voiceVolume: 0.9,
        musicVolume: 0.4,
        sfxVolume: 0.8,
        reducedMotion: false,
        support: 'auto',
        sessionMinutes: 20,
        timezone,
        pinHash: creds.pinHash,
        pinSalt: creds.pinSalt,
        pinParams: creds.pinParams,
        updatedAt: nowIso,
      },
    });

    return this.bootstrap();
  }

  async downloadPack(
    version: 'v1' | 'v2',
    options?: {
      activateImmediately?: boolean;
      simulateCorruptHash?: boolean;
      simulateQuotaExceeded?: boolean;
      simulateInterrupted?: boolean;
    }
  ): Promise<PackVerificationResult> {
    return downloadAndVerifyPack(this.repo, version, options);
  }

  async activateStagedUpdate(version: string) {
    return activateStagedPackAtBoundary(this.repo, version);
  }

  async startSampleShellRun(missionId = 'M09'): Promise<RunRecord> {
    const state = await this.bootstrap();
    if (!state.profile || !state.activeSession) {
      throw new Error('Crie o perfil antes de iniciar uma missão');
    }
    const packVersion = state.pack.activeVersion ?? 'v1';
    return this.repo.startRun({
      id: `run-${missionId}-${Date.now()}`,
      profileId: state.profile.id,
      missionId,
      packVersion,
      sessionId: state.activeSession.id,
      seed: crypto.getRandomValues(new Uint32Array(1))[0],
      nowIso: new Date().toISOString(),
    });
  }

  async submitMissionStep(params: {
    selectedOptionId: string;
    correct: boolean;
    assistance: AssistanceKind;
    firstAttempt: boolean;
    activeMs?: number;
  }): Promise<CommitAttemptOutcome> {
    if (this.inFlightAttempt) {
      return { status: 'conflict', reason: 'Duplo toque bloqueado durante gravação' };
    }
    this.inFlightAttempt = true;
    try {
      const primary = await this.repo.getPrimaryProfile();
      if (!primary) return { status: 'conflict', reason: 'Perfil ausente' };
      const run = await this.repo.getActiveRun(primary.profile.id);
      if (!run) return { status: 'conflict', reason: 'Nenhuma run ativa' };

      const missionDef = MISSION_BY_ID.get(run.missionId) ?? MISSION_BY_ID.get('M09')!;
      const stepDef = missionDef.steps[Math.min(run.stepIndex, missionDef.steps.length - 1)];
      const nowIso = new Date().toISOString();
      const localDay = toLocalCalendarDay(nowIso, primary.settings.timezone);
      return await this.repo.commitAttemptAtomic({
        runId: run.id,
        itemId: stepDef.id,
        wordId: stepDef.wordId,
        skill: stepDef.skill,
        contextId: stepDef.contextId,
        ordinal: run.nextAttemptOrdinal,
        selectedOptionId: params.selectedOptionId,
        correct: params.correct,
        assistance: params.assistance,
        firstAttempt: params.firstAttempt,
        activeMs: params.activeMs ?? 1200,
        localDay,
        nowIso,
        totalSteps: missionDef.steps.length,
        rewardId: missionDef.rewardId,
      });
    } finally {
      this.inFlightAttempt = false;
    }
  }

  async commitSampleShellStep(selectedOptionId: string, correct: boolean): Promise<CommitAttemptOutcome> {
    return this.submitMissionStep({
      selectedOptionId,
      correct,
      assistance: 'none',
      firstAttempt: true,
    });
  }

  async getCompletedMissionIds(): Promise<string[]> {
    const snap = await this.repo.readExportSnapshot();
    if (!snap) return [];
    return snap.completions.map((c) => c.missionId);
  }

  async getDueReviewTemplates(): Promise<Array<{ due: DueReviewCandidate; template: ReviewTemplate }>> {
    const primary = await this.repo.getPrimaryProfile();
    if (!primary) return [];
    const today = toLocalCalendarDay(new Date().toISOString(), primary.settings.timezone);
    const due = await this.repo.listDue(primary.profile.id, today, 8);
    const items: Array<{ due: DueReviewCandidate; template: ReviewTemplate }> = [];
    for (const d of due) {
      const template = REVIEW_TEMPLATE_BY_WORD.get(d.wordId) ?? GARDEN_REVIEW_TEMPLATES.find(t => t.wordId === d.wordId);
      if (template) {
        items.push({ due: d, template });
      }
    }
    return items;
  }

  async getDashboardMetrics(): Promise<ParentDashboardMetrics | null> {
    const snap = await this.repo.readExportSnapshot();
    if (!snap) return null;
    const today = toLocalCalendarDay(new Date().toISOString(), snap.settings.timezone);
    return computeParentDashboardMetrics({
      sessions: snap.sessions,
      attempts: snap.attempts,
      mastery: snap.mastery,
      completions: snap.completions,
      rewards: snap.rewards,
      today,
    });
  }

  async toggleRewardEquipped(rewardId: string) {
    const primary = await this.repo.getPrimaryProfile();
    if (!primary) return null;
    return this.repo.toggleRewardEquipped(primary.profile.id, rewardId);
  }

  async applyDiagnosticLevel(level: LearnerLevel): Promise<void> {
    const primary = await this.repo.getPrimaryProfile();
    if (!primary) return;
    await this.repo.updateSettingsAndLevel({
      profileId: primary.profile.id,
      level,
      settingsPatch: {},
    });
  }

  async setAvatarId(avatarId: string): Promise<ProfileRecord | null> {
    const primary = await this.repo.getPrimaryProfile();
    if (!primary) return null;
    const updated = await this.repo.updateSettingsAndLevel({
      profileId: primary.profile.id,
      avatarId,
      settingsPatch: {},
    });
    return updated.profile;
  }

  async pauseRun(runId: string): Promise<RunRecord | null> {
    return this.repo.setRunStatus(runId, 'paused', new Date().toISOString());
  }

  async resumeRun(runId: string): Promise<RunRecord | null> {
    return this.repo.setRunStatus(runId, 'active', new Date().toISOString());
  }

  async recordActiveElapsed(sessionId: string, deltaMs: number, state: SessionRecord['state']): Promise<SessionRecord | null> {
    return this.repo.accumulateSessionActiveMs(sessionId, deltaMs, state, new Date().toISOString());
  }

  async exportBackupJson(): Promise<string> {
    const env = await exportBackupEnvelope(this.repo);
    return JSON.stringify(env, null, 2);
  }

  async previewBackup(rawText: string): Promise<BackupPreview> {
    const res = await parseAndValidateBackup(rawText);
    return res.preview;
  }

  async importBackup(rawText: string, confirm: boolean, newPin?: string) {
    return importBackupValidated(this.repo, rawText, {
      confirm,
      newPinIfNoDeviceProfile: newPin,
    });
  }

  async deleteProfile(confirmFirst: boolean, confirmSecond: boolean): Promise<boolean> {
    if (!confirmFirst || !confirmSecond) return false;
    await this.repo.deleteProfileAtomic();
    this.pinGate.lock();
    return true;
  }

  async recordPractice(params: {
    itemId: string; wordId: string; contextId: string; selectedOptionId: string;
    skill?: 'listening' | 'reading' | 'recall';
    correct: boolean; firstAttempt: boolean; assistance: AssistanceKind; checkpoint?: string;
  }): Promise<void> {
    const primary = await this.repo.getPrimaryProfile();
    if (!primary) throw new Error('Perfil ausente');
    const nowIso = new Date().toISOString();
    const session = await this.repo.startOrResumeSession(primary.profile.id,
      `sess-${nowIso.slice(0, 10)}`, nowIso);
    await this.repo.recordPracticeAtomic({
      ...params, id: `practice-${crypto.randomUUID()}`, profileId: primary.profile.id,
      sessionId: session.id, skill: params.skill ?? 'listening',
      localDay: toLocalCalendarDay(nowIso, primary.settings.timezone), nowIso,
    });
  }

  async getCityAdventure(): Promise<string | null> {
    const value = await this.repo.getMetadata('cityAdventure');
    return typeof value === 'string' ? value : null;
  }

  async saveCityAdventure(checkpoint: string): Promise<void> {
    await this.repo.setMetadata('cityAdventure', checkpoint);
  }

  async getSchoolWords(): Promise<SchoolWordRecord[]> {
    const raw = await this.repo.getMetadata('schoolWords');
    if (typeof raw !== 'string') return [];
    try {
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? (parsed as SchoolWordRecord[]) : [];
    } catch {
      return [];
    }
  }

  async addSchoolWord(wordEn: string, meaningPt: string): Promise<SchoolWordRecord[]> {
    const cleanEn = wordEn.trim().toLowerCase().slice(0, 32);
    const cleanPt = meaningPt.trim().slice(0, 48);
    if (!cleanEn || !cleanPt) {
      throw new Error('Preencha a palavra em inglês e o significado em português.');
    }
    const existing = await this.getSchoolWords();
    const dedup = existing.filter((w) => w.wordEn.toLowerCase() !== cleanEn);
    const next: SchoolWordRecord[] = [
      {
        id: `sw-${crypto.randomUUID().slice(0, 8)}`,
        wordEn: cleanEn,
        meaningPt: cleanPt,
        practicedCount: 0,
        createdAt: new Date().toISOString(),
      },
      ...dedup,
    ].slice(0, 40);
    await this.repo.setMetadata('schoolWords', JSON.stringify(next));
    return next;
  }

  async removeSchoolWord(id: string): Promise<SchoolWordRecord[]> {
    const existing = await this.getSchoolWords();
    const next = existing.filter((w) => w.id !== id);
    await this.repo.setMetadata('schoolWords', JSON.stringify(next));
    return next;
  }

  async markSchoolWordPracticed(id: string): Promise<SchoolWordRecord[]> {
    const existing = await this.getSchoolWords();
    const nowIso = new Date().toISOString();
    const next = existing.map((w) =>
      w.id === id ? { ...w, practicedCount: w.practicedCount + 1, lastPracticedAt: nowIso } : w
    );
    await this.repo.setMetadata('schoolWords', JSON.stringify(next));
    return next;
  }

  async getGardenCompletions(): Promise<string[]> {
    const raw = await this.repo.getMetadata('gardenCompletions');
    if (typeof raw !== 'string') return [];
    try {
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? (parsed as string[]) : [];
    } catch {
      return [];
    }
  }

  async completeGardenMission(missionId: string): Promise<string[]> {
    const existing = await this.getGardenCompletions();
    if (existing.includes(missionId)) return existing;
    const next = [...existing, missionId];
    await this.repo.setMetadata('gardenCompletions', JSON.stringify(next));
    return next;
  }
}
