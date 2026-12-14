export type PackState = 'missing' | 'staging' | 'ready' | 'failed';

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

export interface PackRecord {
  version: string;
  manifestHash: string;
  state: 'staging' | 'ready' | 'failed';
  cachedAt: string;
  byteSize: number;
  schemaVersion: number;
}

export interface PocRun {
  id: string;
  missionId: string;
  packVersion: string;
  stepIndex: number;
  totalSteps: number;
  nextAttemptOrdinal: number;
  status: 'active' | 'completed';
  updatedAt: string;
}

export interface PocAttempt {
  id: string;
  runId: string;
  itemId: string;
  ordinal: number;
  stepIndex: number;
  selectedOptionId: string;
  correct: boolean;
  occurredAt: string;
}

export type CommitAttemptOutcome =
  | { status: 'committed'; attempt: PocAttempt; run: PocRun }
  | { status: 'idempotent'; attempt: PocAttempt; run: PocRun }
  | { status: 'conflict'; reason: string };

export interface PackVerificationResult {
  ready: boolean;
  state: PackState;
  version: string | null;
  verifiedAssets: number;
  totalAssets: number;
  reason?: string;
}

export interface AudioMetrics {
  unlocked: boolean;
  muted: boolean;
  isPlaying: boolean;
  playCount: number;
  replayCount: number;
  blockedBeforeGesture: number;
  duplicatePrevented: number;
}

export interface StorageDiagnostics {
  schemaVersion: number;
  persistentGranted: boolean | null;
  activePackVersion: string | null;
  activeRun: PocRun | null;
  attemptCount: number;
}
