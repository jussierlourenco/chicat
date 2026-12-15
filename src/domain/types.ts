export type LearnerLevel = 'intro' | 'basic' | 'advanced';
export type SupportLanguage = 'auto' | 'pt' | 'en';
export type PackState = 'missing' | 'staging' | 'ready' | 'failed';
export type SessionState = 'active' | 'paused' | 'ended';
export type RunStatus = 'active' | 'paused' | 'completed';
export type SkillKind = 'listening' | 'reading' | 'recall';
export type AssistanceKind = 'none' | 'hint' | 'reveal';
export type MasteryState = 'presented' | 'practicing' | 'consolidated';

export interface ProfileRecord {
  id: string;
  nickname?: string;
  avatarId: string;
  createdAt: string;
  level: LearnerLevel;
}

export interface PinParams {
  algorithm: 'PBKDF2';
  hash: 'SHA-256';
  iterations: number;
}

export interface SettingsRecord {
  profileId: string;
  voiceVolume: number;
  musicVolume: number;
  sfxVolume: number;
  reducedMotion: boolean;
  support: SupportLanguage;
  sessionMinutes: number;
  timezone: string;
  pinHash: string;
  pinSalt: string;
  pinParams: PinParams;
  updatedAt: string;
}

export type ExportedSettings = Omit<SettingsRecord, 'pinHash' | 'pinSalt' | 'pinParams'>;

export interface PackRecord {
  version: string;
  manifestHash: string;
  state: 'staging' | 'ready' | 'failed';
  cachedAt: string;
  byteSize: number;
  schemaVersion: number;
}

export interface SessionRecord {
  id: string;
  profileId: string;
  startedAt: string;
  lastActiveAt: string;
  activeMs: number;
  endedAt?: string;
  state: SessionState;
}

export interface RunRecord {
  id: string;
  profileId: string;
  missionId: string;
  packVersion: string;
  sessionId: string;
  stepIndex: number;
  nextAttemptOrdinal: number;
  status: RunStatus;
  seed: number;
  updatedAt: string;
}

export interface AttemptRecord {
  id: string;
  profileId: string;
  runId: string;
  sessionId: string;
  itemId: string;
  wordId: string;
  skill: SkillKind;
  selectedOptionId: string;
  correct: boolean;
  assistance: AssistanceKind;
  firstAttempt: boolean;
  occurredAt: string;
  localDay: string;
  activeMs: number;
  engineVersion: string;
}

export interface MasteryRecord {
  profileId: string;
  wordId: string;
  skill: SkillKind;
  stage: number;
  dueDay: string;
  independentSuccessCount: number;
  lastEvidenceDay?: string;
  lastContextId?: string;
  eligibleContextIds?: string[];
  lastAttemptAt: string;
  state: MasteryState;
}

export interface CompletionRecord {
  profileId: string;
  missionId: string;
  completedAt: string;
  firstRunId: string;
  packVersion: string;
}

export interface RewardRecord {
  profileId: string;
  rewardId: string;
  sourceMissionId: string;
  earnedAt: string;
  equipped: boolean;
}

export interface MetadataRecord {
  key: 'activePack' | 'stagedPack' | 'schemaVersion' | 'engineVersion' | 'lastBackupAt' | 'schoolWords' | 'gardenCompletions' | 'cityAdventure';
  value: string | number;
}

export interface PackAssetEntry {
  id: string;
  path: string;
  sha256: string;
  bytes: number;
  mime: string;
  provenanceId: string;
}

export interface PackManifest {
  version: string;
  schemaVersion: number;
  engineVersion: string;
  assets: PackAssetEntry[];
}

export interface BackupDataPayload {
  profile: ProfileRecord;
  settings: ExportedSettings;
  sessions: SessionRecord[];
  runs: RunRecord[];
  attempts: AttemptRecord[];
  mastery: MasteryRecord[];
  completions: CompletionRecord[];
  rewards: RewardRecord[];
  metadata: MetadataRecord[];
}

export interface BackupEnvelope {
  version: number;
  schemaVersion: number;
  exportedAt: string;
  checksum: string;
  data: BackupDataPayload;
}

export interface BackupPreview {
  valid: boolean;
  error?: string;
  profileNickname?: string;
  level?: LearnerLevel;
  exportedAt?: string;
  counts?: {
    sessions: number;
    runs: number;
    attempts: number;
    mastery: number;
    completions: number;
    rewards: number;
  };
}

export interface PackVerificationResult {
  ready: boolean;
  state: PackState;
  activeVersion: string | null;
  stagedVersion: string | null;
  verifiedAssets: number;
  totalAssets: number;
  reason?: string;
}

export type CommitAttemptOutcome =
  | { status: 'committed'; attempt: AttemptRecord; run: RunRecord; completion?: CompletionRecord; reward?: RewardRecord }
  | { status: 'idempotent'; attempt: AttemptRecord; run: RunRecord }
  | { status: 'conflict'; reason: string };

export interface SchoolWordRecord {
  id: string;
  wordEn: string;
  meaningPt: string;
  practicedCount: number;
  createdAt: string;
  lastPracticedAt?: string;
}
