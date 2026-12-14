import { PocAudioAdapter } from '@/adapters/audio';
import { PocIdbAdapter } from '@/adapters/idb';
import { downloadAndVerifyPack, verifyOfflinePackIntegrity } from '@/adapters/packCache';
import type {
  AudioMetrics,
  CommitAttemptOutcome,
  PackVerificationResult,
  PocRun,
  StorageDiagnostics,
} from '@/domain/pocTypes';

export const DEFAULT_RUN_ID = 'poc-run-m09-01';
export const DEFAULT_MISSION_ID = 'M09-POC';
export const DEFAULT_TOTAL_STEPS = 3;

export interface PocSnapshot {
  pack: PackVerificationResult;
  run: PocRun;
  storage: StorageDiagnostics;
  audio: AudioMetrics;
}

export class PocApplicationService {
  readonly idb = new PocIdbAdapter();
  readonly audio = new PocAudioAdapter();
  private inFlightCommit = false;

  async bootstrap(): Promise<PocSnapshot> {
    if (typeof navigator !== 'undefined' && navigator.storage?.persist) {
      await navigator.storage.persist().catch(() => false);
    }
    const pack = await verifyOfflinePackIntegrity(this.idb);
    const run = await this.idb.getOrCreateRun(
      DEFAULT_RUN_ID,
      DEFAULT_MISSION_ID,
      pack.version ?? 'poc-v1',
      DEFAULT_TOTAL_STEPS
    );
    const storage = await this.idb.getDiagnostics(DEFAULT_RUN_ID);
    return {
      pack,
      run,
      storage,
      audio: this.audio.getMetrics(),
    };
  }

  async downloadPack(simulateCorruptedHash = false): Promise<PackVerificationResult> {
    return downloadAndVerifyPack(this.idb, '/packs/poc-v1/manifest.json', {
      simulateCorruptedHash,
    });
  }

  async verifyPackIntegrity(): Promise<PackVerificationResult> {
    return verifyOfflinePackIntegrity(this.idb);
  }

  async submitStepChoice(optionId: string, correct: boolean): Promise<CommitAttemptOutcome> {
    if (this.inFlightCommit) {
      return { status: 'conflict', reason: 'Double-tap blocked while commit in progress' };
    }
    this.inFlightCommit = true;
    try {
      const current = await this.idb.getOrCreateRun(
        DEFAULT_RUN_ID,
        DEFAULT_MISSION_ID,
        'poc-v1',
        DEFAULT_TOTAL_STEPS
      );
      const itemId = `step-${current.stepIndex + 1}`;
      return await this.idb.commitAttemptAtomic({
        runId: current.id,
        itemId,
        ordinal: current.nextAttemptOrdinal,
        selectedOptionId: optionId,
        correct,
      });
    } finally {
      this.inFlightCommit = false;
    }
  }
}
