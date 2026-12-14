import { beforeEach, describe, expect, it } from 'vitest';
import { IDBFactory } from 'fake-indexeddb';
import { PocIdbAdapter } from '@/adapters/idb';
import type { PackRecord } from '@/domain/pocTypes';

describe('PocIdbAdapter', () => {
  let factory: IDBFactory;
  let adapter: PocIdbAdapter;

  beforeEach(() => {
    factory = new IDBFactory();
    adapter = new PocIdbAdapter(factory, 'test-poc-db');
  });

  describe('getOrCreateRun', () => {
    it('creates a new run with initial defaults when absent', async () => {
      const run = await adapter.getOrCreateRun('run-001', 'mission-1', '1.0.0', 3);

      expect(run.id).toBe('run-001');
      expect(run.missionId).toBe('mission-1');
      expect(run.packVersion).toBe('1.0.0');
      expect(run.stepIndex).toBe(0);
      expect(run.totalSteps).toBe(3);
      expect(run.nextAttemptOrdinal).toBe(1);
      expect(run.status).toBe('active');
      expect(typeof run.updatedAt).toBe('string');
    });

    it('resumes and returns the existing run without overwriting progress', async () => {
      const created = await adapter.getOrCreateRun('run-001', 'mission-1', '1.0.0', 3);
      const committed = await adapter.commitAttemptAtomic({
        runId: 'run-001',
        itemId: 'item-1',
        ordinal: 1,
        selectedOptionId: 'opt-a',
        correct: true,
      });
      expect(committed.status).toBe('committed');

      const resumed = await adapter.getOrCreateRun('run-001', 'mission-1', '1.0.0', 3);
      expect(resumed.id).toBe(created.id);
      expect(resumed.stepIndex).toBe(1);
      expect(resumed.nextAttemptOrdinal).toBe(2);
      expect(resumed.status).toBe('active');
    });
  });

  describe('commitAttemptAtomic', () => {
    it('atomically stores attempt and advances run across incorrect, correct, and final steps', async () => {
      await adapter.getOrCreateRun('run-atomic', 'mission-1', '1.0.0', 2);

      // Step 0: incorrect attempt keeps stepIndex=0 and advances ordinal to 2
      const first = await adapter.commitAttemptAtomic({
        runId: 'run-atomic',
        itemId: 'item-1',
        ordinal: 1,
        selectedOptionId: 'opt-wrong',
        correct: false,
      });
      expect(first.status).toBe('committed');
      if (first.status !== 'committed') throw new Error('expected committed');
      expect(first.run.stepIndex).toBe(0);
      expect(first.run.nextAttemptOrdinal).toBe(2);
      expect(first.run.status).toBe('active');
      expect(first.attempt.stepIndex).toBe(0);

      // Step 0: correct attempt advances stepIndex=1 and ordinal=3
      const second = await adapter.commitAttemptAtomic({
        runId: 'run-atomic',
        itemId: 'item-1',
        ordinal: 2,
        selectedOptionId: 'opt-right',
        correct: true,
      });
      expect(second.status).toBe('committed');
      if (second.status !== 'committed') throw new Error('expected committed');
      expect(second.run.stepIndex).toBe(1);
      expect(second.run.nextAttemptOrdinal).toBe(3);
      expect(second.run.status).toBe('active');

      // Step 1 (final): correct attempt marks run completed
      const third = await adapter.commitAttemptAtomic({
        runId: 'run-atomic',
        itemId: 'item-2',
        ordinal: 3,
        selectedOptionId: 'opt-right-2',
        correct: true,
      });
      expect(third.status).toBe('committed');
      if (third.status !== 'committed') throw new Error('expected committed');
      expect(third.run.stepIndex).toBe(2);
      expect(third.run.nextAttemptOrdinal).toBe(4);
      expect(third.run.status).toBe('completed');

      const attempts = await adapter.listAttempts('run-atomic');
      expect(attempts).toHaveLength(3);
      const resumed = await adapter.getOrCreateRun('run-atomic', 'mission-1', '1.0.0', 2);
      expect(resumed).toEqual(third.run);
    });

    it('returns idempotent on identical retry without duplicating attempts or advancing run', async () => {
      await adapter.getOrCreateRun('run-idem', 'mission-1', '1.0.0', 3);

      // Use correct: false so run.stepIndex stays at 0 and candidate.stepIndex matches existing.stepIndex
      const first = await adapter.commitAttemptAtomic({
        runId: 'run-idem',
        itemId: 'item-1',
        ordinal: 1,
        selectedOptionId: 'opt-a',
        correct: false,
      });
      expect(first.status).toBe('committed');

      const retry = await adapter.commitAttemptAtomic({
        runId: 'run-idem',
        itemId: 'item-1',
        ordinal: 1,
        selectedOptionId: 'opt-a',
        correct: false,
      });
      expect(retry.status).toBe('idempotent');
      if (retry.status !== 'idempotent' || first.status !== 'committed') {
        throw new Error('unexpected outcome');
      }
      expect(retry.attempt).toEqual(first.attempt);
      expect(retry.run).toEqual(first.run);

      const attempts = await adapter.listAttempts('run-idem');
      expect(attempts).toHaveLength(1);

      // Also verify idempotent retry works after a correct: true commit that advanced run.stepIndex
      const second = await adapter.commitAttemptAtomic({
        runId: 'run-idem',
        itemId: 'item-1',
        ordinal: 2,
        selectedOptionId: 'opt-correct',
        correct: true,
      });
      expect(second.status).toBe('committed');

      const retryAfterAdvance = await adapter.commitAttemptAtomic({
        runId: 'run-idem',
        itemId: 'item-1',
        ordinal: 2,
        selectedOptionId: 'opt-correct',
        correct: true,
      });
      expect(retryAfterAdvance.status).toBe('idempotent');
      if (retryAfterAdvance.status !== 'idempotent' || second.status !== 'committed') {
        throw new Error('unexpected outcome');
      }
      expect(retryAfterAdvance.attempt).toEqual(second.attempt);
      expect(retryAfterAdvance.run).toEqual(second.run);
      expect(await adapter.listAttempts('run-idem')).toHaveLength(2);
    });

    it('returns conflict on payload mismatch for existing attempt id and preserves state', async () => {
      await adapter.getOrCreateRun('run-conflict-payload', 'mission-1', '1.0.0', 3);
      const initial = await adapter.commitAttemptAtomic({
        runId: 'run-conflict-payload',
        itemId: 'item-1',
        ordinal: 1,
        selectedOptionId: 'opt-a',
        correct: false,
      });
      expect(initial.status).toBe('committed');

      const mismatchOption = await adapter.commitAttemptAtomic({
        runId: 'run-conflict-payload',
        itemId: 'item-1',
        ordinal: 1,
        selectedOptionId: 'opt-b',
        correct: false,
      });

      expect(mismatchOption.status).toBe('conflict');
      if (mismatchOption.status === 'conflict') {
        expect(mismatchOption.reason).toContain('different payload');
      }

      const mismatchCorrect = await adapter.commitAttemptAtomic({
        runId: 'run-conflict-payload',
        itemId: 'item-1',
        ordinal: 1,
        selectedOptionId: 'opt-a',
        correct: true,
      });
      expect(mismatchCorrect.status).toBe('conflict');

      const attempts = await adapter.listAttempts('run-conflict-payload');
      expect(attempts).toHaveLength(1);
      expect(attempts[0].selectedOptionId).toBe('opt-a');
      expect(attempts[0].correct).toBe(false);

      const run = await adapter.getOrCreateRun('run-conflict-payload', 'mission-1', '1.0.0', 3);
      expect(run.stepIndex).toBe(0);
      expect(run.nextAttemptOrdinal).toBe(2);
    });

    it('returns conflict on unexpected ordinal and leaves runs and attempts unchanged', async () => {
      await adapter.getOrCreateRun('run-conflict-ord', 'mission-1', '1.0.0', 3);

      const outOfOrder = await adapter.commitAttemptAtomic({
        runId: 'run-conflict-ord',
        itemId: 'item-1',
        ordinal: 2,
        selectedOptionId: 'opt-a',
        correct: true,
      });

      expect(outOfOrder.status).toBe('conflict');
      if (outOfOrder.status === 'conflict') {
        expect(outOfOrder.reason).toContain('Expected ordinal 1, got 2');
      }

      const attempts = await adapter.listAttempts('run-conflict-ord');
      expect(attempts).toHaveLength(0);

      const run = await adapter.getOrCreateRun('run-conflict-ord', 'mission-1', '1.0.0', 3);
      expect(run.stepIndex).toBe(0);
      expect(run.nextAttemptOrdinal).toBe(1);
    });

    it('returns conflict when run does not exist', async () => {
      const missing = await adapter.commitAttemptAtomic({
        runId: 'missing-run',
        itemId: 'item-1',
        ordinal: 1,
        selectedOptionId: 'opt-a',
        correct: true,
      });

      expect(missing.status).toBe('conflict');
      if (missing.status === 'conflict') {
        expect(missing.reason).toContain('not found');
      }
    });
  });

  describe('simulateAbortedCommit', () => {
    it('aborts transaction and leaves runs and attempts completely unchanged', async () => {
      const initialRun = await adapter.getOrCreateRun('run-abort', 'mission-1', '1.0.0', 3);
      await adapter.commitAttemptAtomic({
        runId: 'run-abort',
        itemId: 'item-1',
        ordinal: 1,
        selectedOptionId: 'opt-a',
        correct: true,
      });

      const beforeRun = await adapter.getOrCreateRun('run-abort', 'mission-1', '1.0.0', 3);
      const beforeAttempts = await adapter.listAttempts('run-abort');
      expect(beforeRun.id).toBe(initialRun.id);
      expect(beforeAttempts).toHaveLength(1);

      const aborted = await adapter.simulateAbortedCommit('run-abort', 'item-2', 2);
      expect(aborted).toBe(true);

      const afterRun = await adapter.getOrCreateRun('run-abort', 'mission-1', '1.0.0', 3);
      const afterAttempts = await adapter.listAttempts('run-abort');
      expect(afterRun).toEqual(beforeRun);
      expect(afterAttempts).toEqual(beforeAttempts);
    });
  });

  describe('savePack, getActivePackVersion, and getPack', () => {
    it('returns null active pack and undefined pack record initially', async () => {
      expect(await adapter.getActivePackVersion()).toBeNull();
      expect(await adapter.getPack('1.0.0')).toBeUndefined();
    });

    it('saves staging/failed packs without changing active pack, and sets active pack on ready', async () => {
      const stagingPack: PackRecord = {
        version: '0.9.0-staging',
        manifestHash: 'a'.repeat(64),
        state: 'staging',
        cachedAt: '2026-01-01T00:00:00.000Z',
        byteSize: 1024,
        schemaVersion: 1,
      };
      await adapter.savePack(stagingPack);
      expect(await adapter.getPack('0.9.0-staging')).toEqual(stagingPack);
      expect(await adapter.getActivePackVersion()).toBeNull();

      const readyPackV1: PackRecord = {
        version: '1.0.0',
        manifestHash: 'b'.repeat(64),
        state: 'ready',
        cachedAt: '2026-01-01T00:01:00.000Z',
        byteSize: 2048,
        schemaVersion: 1,
      };
      await adapter.savePack(readyPackV1);
      expect(await adapter.getPack('1.0.0')).toEqual(readyPackV1);
      expect(await adapter.getActivePackVersion()).toBe('1.0.0');

      const failedPack: PackRecord = {
        version: '1.1.0-bad',
        manifestHash: 'c'.repeat(64),
        state: 'failed',
        cachedAt: '2026-01-01T00:02:00.000Z',
        byteSize: 512,
        schemaVersion: 1,
      };
      await adapter.savePack(failedPack);
      expect(await adapter.getPack('1.1.0-bad')).toEqual(failedPack);
      expect(await adapter.getActivePackVersion()).toBe('1.0.0');

      const readyPackV2: PackRecord = {
        version: '2.0.0',
        manifestHash: 'd'.repeat(64),
        state: 'ready',
        cachedAt: '2026-01-01T00:03:00.000Z',
        byteSize: 4096,
        schemaVersion: 1,
      };
      await adapter.savePack(readyPackV2);
      expect(await adapter.getActivePackVersion()).toBe('2.0.0');
      expect(await adapter.getPack('1.0.0')).toEqual(readyPackV1);
      expect(await adapter.getPack('2.0.0')).toEqual(readyPackV2);
    });
  });

  describe('migrateV1ToV2Additive', () => {
    it('upgrades schema from v1 to v2 and preserves all runs and attempts with exact audit counts', async () => {
      // Seed v1 database with two runs and three attempts
      await adapter.getOrCreateRun('run-m1', 'mission-1', '1.0.0', 3);
      await adapter.commitAttemptAtomic({
        runId: 'run-m1',
        itemId: 'item-1',
        ordinal: 1,
        selectedOptionId: 'opt-a',
        correct: false,
      });
      await adapter.commitAttemptAtomic({
        runId: 'run-m1',
        itemId: 'item-1',
        ordinal: 2,
        selectedOptionId: 'opt-b',
        correct: true,
      });

      await adapter.getOrCreateRun('run-m2', 'mission-2', '1.0.0', 2);
      await adapter.commitAttemptAtomic({
        runId: 'run-m2',
        itemId: 'item-x',
        ordinal: 1,
        selectedOptionId: 'opt-x',
        correct: true,
      });

      const diagBefore = await adapter.getDiagnostics('run-m1');
      expect(diagBefore.schemaVersion).toBe(1);
      expect(diagBefore.attemptCount).toBe(3);

      const run1Before = await adapter.getOrCreateRun('run-m1', 'mission-1', '1.0.0', 3);
      const run2Before = await adapter.getOrCreateRun('run-m2', 'mission-2', '1.0.0', 2);
      const attempts1Before = await adapter.listAttempts('run-m1');
      const attempts2Before = await adapter.listAttempts('run-m2');

      const audit = await adapter.migrateV1ToV2Additive();

      expect(audit.version).toBe(2);
      expect(typeof audit.migratedAt).toBe('string');
      expect(audit.preservedRuns).toBe(2);
      expect(audit.preservedAttempts).toBe(3);

      const diagAfter = await adapter.getDiagnostics('run-m1');
      expect(diagAfter.schemaVersion).toBe(2);
      expect(diagAfter.attemptCount).toBe(3);

      expect(await adapter.getOrCreateRun('run-m1', 'mission-1', '1.0.0', 3)).toEqual(run1Before);
      expect(await adapter.getOrCreateRun('run-m2', 'mission-2', '1.0.0', 2)).toEqual(run2Before);
      expect(await adapter.listAttempts('run-m1')).toEqual(attempts1Before);
      expect(await adapter.listAttempts('run-m2')).toEqual(attempts2Before);

      // Verify persisted audit row in migrations_audit object store and continued writes at v2
      const db = await adapter.open(2);
      try {
        const storedAudit = await new Promise<unknown>((resolve, reject) => {
          const tx = db.transaction('migrations_audit', 'readonly');
          const req = tx.objectStore('migrations_audit').get(2);
          req.onsuccess = () => resolve(req.result);
          req.onerror = () => reject(req.error);
        });
        expect(storedAudit).toEqual(audit);
      } finally {
        db.close();
      }

      const postMigrationCommit = await adapter.commitAttemptAtomic({
        runId: 'run-m2',
        itemId: 'item-y',
        ordinal: 2,
        selectedOptionId: 'opt-y',
        correct: true,
      });
      expect(postMigrationCommit.status).toBe('committed');
    });
  });
});
