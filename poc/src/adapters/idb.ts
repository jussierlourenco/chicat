import {
  advanceRunAfterAttempt,
  computeAttemptId,
  evaluateAttemptIdempotency,
} from '@/domain/pocRules';
import type {
  CommitAttemptOutcome,
  PackRecord,
  PocAttempt,
  PocRun,
  StorageDiagnostics,
} from '@/domain/pocTypes';

export const POC_DB_NAME = 'little-english-poc';

const STORES = {
  metadata: 'metadata',
  packs: 'packs',
  runs: 'runs',
  attempts: 'attempts',
  migrationsAudit: 'migrations_audit',
} as const;

export interface MigrationAuditRow {
  version: number;
  migratedAt: string;
  preservedRuns: number;
  preservedAttempts: number;
}

function requestToPromise<T>(req: IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error ?? new Error('IndexedDB request failed'));
  });
}

function transactionDone(tx: IDBTransaction): Promise<void> {
  return new Promise((resolve, reject) => {
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error ?? new Error('IndexedDB transaction failed'));
    tx.onabort = () => reject(tx.error ?? new Error('IndexedDB transaction aborted'));
  });
}

export class PocIdbAdapter {
  private readonly factory: IDBFactory;
  private readonly dbName: string;

  constructor(factory?: IDBFactory, dbName = POC_DB_NAME) {
    const resolved = factory ?? globalThis.indexedDB;
    if (!resolved) {
      throw new Error('IndexedDB not available in this environment');
    }
    this.factory = resolved;
    this.dbName = dbName;
  }

  async open(targetVersion = 1): Promise<IDBDatabase> {
    return new Promise((resolve, reject) => {
      const req = this.factory.open(this.dbName, targetVersion);
      req.onupgradeneeded = (event) => {
        const db = req.result;
        const oldVersion = event.oldVersion;

        if (oldVersion < 1) {
          if (!db.objectStoreNames.contains(STORES.metadata)) {
            db.createObjectStore(STORES.metadata, { keyPath: 'key' });
          }
          if (!db.objectStoreNames.contains(STORES.packs)) {
            db.createObjectStore(STORES.packs, { keyPath: 'version' });
          }
          if (!db.objectStoreNames.contains(STORES.runs)) {
            const runsStore = db.createObjectStore(STORES.runs, { keyPath: 'id' });
            runsStore.createIndex('by_status', 'status', { unique: false });
          }
          if (!db.objectStoreNames.contains(STORES.attempts)) {
            const attemptsStore = db.createObjectStore(STORES.attempts, { keyPath: 'id' });
            attemptsStore.createIndex('by_run', 'runId', { unique: false });
          }
        }

        if (oldVersion < 2 && targetVersion >= 2) {
          if (!db.objectStoreNames.contains(STORES.migrationsAudit)) {
            db.createObjectStore(STORES.migrationsAudit, { keyPath: 'version' });
          }
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error ?? new Error('Failed to open IndexedDB'));
    });
  }

  private async openCurrent(): Promise<IDBDatabase> {
    const first = await this.open(1).catch(async () => {
      // If DB is already at v2+, open without forcing downgrade
      return new Promise<IDBDatabase>((resolve, reject) => {
        const req = this.factory.open(this.dbName);
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => reject(req.error ?? new Error('Failed to open existing IndexedDB'));
      });
    });
    return first;
  }

  async getPack(version: string): Promise<PackRecord | undefined> {
    const db = await this.openCurrent();
    try {
      const tx = db.transaction(STORES.packs, 'readonly');
      return await requestToPromise(tx.objectStore(STORES.packs).get(version));
    } finally {
      db.close();
    }
  }

  async savePack(record: PackRecord): Promise<void> {
    const db = await this.openCurrent();
    try {
      const tx = db.transaction([STORES.packs, STORES.metadata], 'readwrite');
      tx.objectStore(STORES.packs).put(record);
      if (record.state === 'ready') {
        tx.objectStore(STORES.metadata).put({ key: 'activePack', value: record.version });
      }
      await transactionDone(tx);
    } finally {
      db.close();
    }
  }

  async getActivePackVersion(): Promise<string | null> {
    const db = await this.openCurrent();
    try {
      const tx = db.transaction(STORES.metadata, 'readonly');
      const row = (await requestToPromise(tx.objectStore(STORES.metadata).get('activePack'))) as
        | { key: string; value: string }
        | undefined;
      return row?.value ?? null;
    } finally {
      db.close();
    }
  }

  async getOrCreateRun(runId: string, missionId: string, packVersion: string, totalSteps: number): Promise<PocRun> {
    const db = await this.openCurrent();
    try {
      const tx = db.transaction(STORES.runs, 'readwrite');
      const store = tx.objectStore(STORES.runs);
      const existing = (await requestToPromise(store.get(runId))) as PocRun | undefined;
      if (existing) {
        await transactionDone(tx);
        return existing;
      }
      const created: PocRun = {
        id: runId,
        missionId,
        packVersion,
        stepIndex: 0,
        totalSteps,
        nextAttemptOrdinal: 1,
        status: 'active',
        updatedAt: new Date().toISOString(),
      };
      store.put(created);
      await transactionDone(tx);
      return created;
    } finally {
      db.close();
    }
  }

  async commitAttemptAtomic(params: {
    runId: string;
    itemId: string;
    ordinal: number;
    selectedOptionId: string;
    correct: boolean;
  }): Promise<CommitAttemptOutcome> {
    const db = await this.openCurrent();
    try {
      const tx = db.transaction([STORES.runs, STORES.attempts], 'readwrite');
      const runsStore = tx.objectStore(STORES.runs);
      const attemptsStore = tx.objectStore(STORES.attempts);

      const run = (await requestToPromise(runsStore.get(params.runId))) as PocRun | undefined;
      if (!run) {
        tx.abort();
        return { status: 'conflict', reason: `Run ${params.runId} not found` };
      }

      const attemptId = computeAttemptId(params.runId, params.itemId, params.ordinal);
      const existing = (await requestToPromise(attemptsStore.get(attemptId))) as PocAttempt | undefined;
      const nowIso = new Date().toISOString();
      const candidate: PocAttempt = {
        id: attemptId,
        runId: params.runId,
        itemId: params.itemId,
        ordinal: params.ordinal,
        stepIndex: existing ? existing.stepIndex : run.stepIndex,
        selectedOptionId: params.selectedOptionId,
        correct: params.correct,
        occurredAt: nowIso,
      };

      const check = evaluateAttemptIdempotency(existing, candidate);
      if (check === 'idempotent' && existing) {
        await transactionDone(tx);
        return { status: 'idempotent', attempt: existing, run };
      }
      if (check === 'conflict') {
        tx.abort();
        return { status: 'conflict', reason: `Attempt ${attemptId} already exists with different payload` };
      }

      if (params.ordinal !== run.nextAttemptOrdinal) {
        tx.abort();
        return {
          status: 'conflict',
          reason: `Expected ordinal ${run.nextAttemptOrdinal}, got ${params.ordinal}`,
        };
      }

      const updatedRun = advanceRunAfterAttempt(run, params.correct, nowIso);
      attemptsStore.put(candidate);
      runsStore.put(updatedRun);
      await transactionDone(tx);
      return { status: 'committed', attempt: candidate, run: updatedRun };
    } finally {
      db.close();
    }
  }

  async simulateAbortedCommit(runId: string, itemId: string, ordinal: number): Promise<boolean> {
    const db = await this.openCurrent();
    try {
      const tx = db.transaction([STORES.runs, STORES.attempts], 'readwrite');
      const attemptsStore = tx.objectStore(STORES.attempts);
      const attemptId = computeAttemptId(runId, itemId, ordinal);
      attemptsStore.put({
        id: attemptId,
        runId,
        itemId,
        ordinal,
        stepIndex: 99,
        selectedOptionId: 'aborted',
        correct: true,
        occurredAt: new Date().toISOString(),
      } satisfies PocAttempt);
      tx.abort();
      try {
        await transactionDone(tx);
        return false;
      } catch {
        return true;
      }
    } finally {
      db.close();
    }
  }

  async listAttempts(runId: string): Promise<PocAttempt[]> {
    const db = await this.openCurrent();
    try {
      const tx = db.transaction(STORES.attempts, 'readonly');
      const index = tx.objectStore(STORES.attempts).index('by_run');
      return (await requestToPromise(index.getAll(runId))) as PocAttempt[];
    } finally {
      db.close();
    }
  }

  async migrateV1ToV2Additive(): Promise<MigrationAuditRow> {
    const db = await this.open(2);
    try {
      const tx = db.transaction([STORES.runs, STORES.attempts, STORES.migrationsAudit], 'readwrite');
      const runs = (await requestToPromise(tx.objectStore(STORES.runs).getAll())) as PocRun[];
      const attempts = (await requestToPromise(tx.objectStore(STORES.attempts).getAll())) as PocAttempt[];
      const audit: MigrationAuditRow = {
        version: 2,
        migratedAt: new Date().toISOString(),
        preservedRuns: runs.length,
        preservedAttempts: attempts.length,
      };
      tx.objectStore(STORES.migrationsAudit).put(audit);
      await transactionDone(tx);
      return audit;
    } finally {
      db.close();
    }
  }

  async resetPocData(): Promise<void> {
    const db = await this.openCurrent();
    try {
      const names = Array.from(db.objectStoreNames);
      const tx = db.transaction(names, 'readwrite');
      for (const name of names) {
        tx.objectStore(name).clear();
      }
      await transactionDone(tx);
    } finally {
      db.close();
    }
  }

  async getDiagnostics(runId: string): Promise<StorageDiagnostics> {
    const db = await this.openCurrent();
    let persistentGranted: boolean | null = null;
    if (typeof navigator !== 'undefined' && navigator.storage?.persisted) {
      persistentGranted = await navigator.storage.persisted().catch(() => null);
    }
    try {
      const tx = db.transaction([STORES.metadata, STORES.runs, STORES.attempts], 'readonly');
      const activePackRow = (await requestToPromise(tx.objectStore(STORES.metadata).get('activePack'))) as
        | { key: string; value: string }
        | undefined;
      const activeRun = (await requestToPromise(tx.objectStore(STORES.runs).get(runId))) as PocRun | undefined;
      const attempts = (await requestToPromise(tx.objectStore(STORES.attempts).getAll())) as PocAttempt[];
      return {
        schemaVersion: db.version,
        persistentGranted,
        activePackVersion: activePackRow?.value ?? null,
        activeRun: activeRun ?? null,
        attemptCount: attempts.length,
      };
    } finally {
      db.close();
    }
  }
}
