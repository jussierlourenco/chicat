import { describe, expect, it } from 'vitest';
import { IDBFactory } from 'fake-indexeddb';
import type { ProfileRecord, SettingsRecord } from '@/domain/types';
import { BACKUP_MAX_BYTES, canonicalStringify } from '@/domain/validation';
import { AppIdbRepository, DB_NAME } from '@/adapters/idb';
import {
  exportBackupEnvelope,
  importBackupValidated,
  parseAndValidateBackup,
  sha256HexString,
} from '@/adapters/backup';
import { DomesticPinGate, derivePinHash, verifyPinHash } from '@/adapters/pinCrypto';

const NOW_ISO = '2026-12-14T12:00:00.000Z';
const LOCAL_DAY = '2026-12-14';

function createRepo(): { factory: IDBFactory; repo: AppIdbRepository } {
  const factory = new IDBFactory();
  const repo = new AppIdbRepository(factory, `${DB_NAME}-test`);
  return { factory, repo };
}

async function seedProfileAndSession(
  repo: AppIdbRepository,
  options: { pin?: string; profileId?: string; nickname?: string; sessionId?: string } = {}
): Promise<{ profile: ProfileRecord; settings: SettingsRecord; sessionId: string }> {
  const profileId = options.profileId ?? 'profile-synth-1';
  const sessionId = options.sessionId ?? 'sess-synth-1';
  const pinCreds = await derivePinHash(options.pin ?? '1234', new Uint8Array(16).fill(7), 1_000);

  const profile: ProfileRecord = {
    id: profileId,
    nickname: options.nickname ?? 'Piper',
    avatarId: 'avatar-fox',
    createdAt: NOW_ISO,
    level: 'intro',
  };
  const settings: SettingsRecord = {
    profileId,
    voiceVolume: 0.9,
    musicVolume: 0.3,
    sfxVolume: 0.7,
    reducedMotion: false,
    support: 'auto',
    sessionMinutes: 15,
    timezone: 'America/Sao_Paulo',
    pinHash: pinCreds.pinHash,
    pinSalt: pinCreds.pinSalt,
    pinParams: pinCreds.pinParams,
    updatedAt: NOW_ISO,
  };
  await repo.createProfileWithSettings({ profile, settings });
  await repo.startOrResumeSession(profileId, sessionId, NOW_ISO);
  return { profile, settings, sessionId };
}

describe('T-DATA01: Atomic IndexedDB commits, idempotency, conflicts, single active run, abort safety', () => {
  it('commits attempts, advances run state, and atomically records completion and reward on final step', async () => {
    const { repo } = createRepo();
    const { profile, sessionId } = await seedProfileAndSession(repo);

    const run = await repo.startRun({
      id: 'run-1',
      profileId: profile.id,
      missionId: 'M01',
      packVersion: '1.0.0',
      sessionId,
      seed: 101,
      nowIso: NOW_ISO,
    });
    expect(run.stepIndex).toBe(0);
    expect(run.nextAttemptOrdinal).toBe(1);
    expect(run.status).toBe('active');

    // Step 1: wrong attempt does not advance stepIndex, increments ordinal
    const wrongOutcome = await repo.commitAttemptAtomic({
      runId: run.id,
      itemId: 'item-1',
      wordId: 'W001',
      skill: 'listening',
      ordinal: 1,
      selectedOptionId: 'opt-wrong',
      correct: false,
      assistance: 'none',
      firstAttempt: true,
      activeMs: 500,
      localDay: LOCAL_DAY,
      nowIso: NOW_ISO,
      totalSteps: 2,
      rewardId: 'badge-m01',
    });
    expect(wrongOutcome.status).toBe('committed');
    if (wrongOutcome.status === 'committed') {
      expect(wrongOutcome.run.stepIndex).toBe(0);
      expect(wrongOutcome.run.nextAttemptOrdinal).toBe(2);
      expect(wrongOutcome.run.status).toBe('active');
      expect(wrongOutcome.completion).toBeUndefined();
      expect(wrongOutcome.reward).toBeUndefined();
    }

    // Step 1: correct attempt advances stepIndex to 1
    const step1Outcome = await repo.commitAttemptAtomic({
      runId: run.id,
      itemId: 'item-1',
      wordId: 'W001',
      skill: 'listening',
      ordinal: 2,
      selectedOptionId: 'opt-right',
      correct: true,
      assistance: 'hint',
      firstAttempt: false,
      activeMs: 700,
      localDay: LOCAL_DAY,
      nowIso: NOW_ISO,
      totalSteps: 2,
      rewardId: 'badge-m01',
    });
    expect(step1Outcome.status).toBe('committed');
    if (step1Outcome.status === 'committed') {
      expect(step1Outcome.run.stepIndex).toBe(1);
      expect(step1Outcome.run.nextAttemptOrdinal).toBe(3);
      expect(step1Outcome.run.status).toBe('active');
    }

    // Step 2: final correct attempt completes run and creates completion + reward atomically
    const finalOutcome = await repo.commitAttemptAtomic({
      runId: run.id,
      itemId: 'item-2',
      wordId: 'W002',
      skill: 'reading',
      ordinal: 3,
      selectedOptionId: 'opt-2',
      correct: true,
      assistance: 'none',
      firstAttempt: true,
      activeMs: 800,
      localDay: LOCAL_DAY,
      nowIso: NOW_ISO,
      totalSteps: 2,
      rewardId: 'badge-m01',
    });
    expect(finalOutcome.status).toBe('committed');
    if (finalOutcome.status === 'committed') {
      expect(finalOutcome.run.stepIndex).toBe(2);
      expect(finalOutcome.run.nextAttemptOrdinal).toBe(4);
      expect(finalOutcome.run.status).toBe('completed');
      expect(finalOutcome.completion).toMatchObject({
        profileId: profile.id,
        missionId: 'M01',
        firstRunId: run.id,
        packVersion: '1.0.0',
      });
      expect(finalOutcome.reward).toMatchObject({
        profileId: profile.id,
        rewardId: 'badge-m01',
        sourceMissionId: 'M01',
        equipped: false,
      });
    }

    const snap = await repo.readExportSnapshot();
    expect(snap?.attempts).toHaveLength(3);
    expect(snap?.completions).toHaveLength(1);
    expect(snap?.rewards).toHaveLength(1);
  });

  it('handles idempotent retries and rejects payload or ordinal conflicts without mutating state', async () => {
    const { repo } = createRepo();
    const { profile, sessionId } = await seedProfileAndSession(repo);
    const run = await repo.startRun({
      id: 'run-idem',
      profileId: profile.id,
      missionId: 'M01',
      packVersion: '1.0.0',
      sessionId,
      seed: 1,
      nowIso: NOW_ISO,
    });

    const baseParams = {
      runId: run.id,
      itemId: 'item-1',
      wordId: 'W001',
      skill: 'listening' as const,
      ordinal: 1,
      selectedOptionId: 'opt-a',
      correct: true,
      assistance: 'none' as const,
      firstAttempt: true,
      activeMs: 600,
      localDay: LOCAL_DAY,
      nowIso: NOW_ISO,
      totalSteps: 3,
    };

    const first = await repo.commitAttemptAtomic(baseParams);
    expect(first.status).toBe('committed');

    // Idempotent retry with identical semantic payload
    const retry = await repo.commitAttemptAtomic({ ...baseParams, activeMs: 999 });
    expect(retry.status).toBe('idempotent');
    if (retry.status === 'idempotent') {
      expect(retry.attempt.id).toBe('run-idem:item-1:1');
      expect(retry.run.stepIndex).toBe(1);
      expect(retry.run.nextAttemptOrdinal).toBe(2);
    }

    // Conflict on payload mismatch for same attemptId
    const payloadConflict = await repo.commitAttemptAtomic({
      ...baseParams,
      selectedOptionId: 'opt-different',
    });
    expect(payloadConflict.status).toBe('conflict');

    // Conflict on ordinal mismatch (expected 2, sent 5)
    const ordinalConflict = await repo.commitAttemptAtomic({
      ...baseParams,
      itemId: 'item-2',
      ordinal: 5,
    });
    expect(ordinalConflict.status).toBe('conflict');

    // Verify DB state stayed intact (only 1 attempt, stepIndex=1, nextAttemptOrdinal=2)
    const snap = await repo.readExportSnapshot();
    expect(snap?.attempts).toHaveLength(1);
    expect(snap?.runs[0].stepIndex).toBe(1);
    expect(snap?.runs[0].nextAttemptOrdinal).toBe(2);
  });

  it('enforces at most one active or paused run per profile and allows a new run once completed', async () => {
    const { repo } = createRepo();
    const { profile, sessionId } = await seedProfileAndSession(repo);

    const run1 = await repo.startRun({
      id: 'run-a',
      profileId: profile.id,
      missionId: 'M01',
      packVersion: '1.0.0',
      sessionId,
      seed: 10,
      nowIso: NOW_ISO,
    });

    // Attempting to start another run returns the active run1
    const duplicate = await repo.startRun({
      id: 'run-b',
      profileId: profile.id,
      missionId: 'M02',
      packVersion: '1.0.0',
      sessionId,
      seed: 20,
      nowIso: NOW_ISO,
    });
    expect(duplicate.id).toBe(run1.id);

    // Pausing run1 still prevents creating run-b
    await repo.setRunStatus(run1.id, 'paused', NOW_ISO);
    const activeOrPaused = await repo.getActiveRun(profile.id);
    expect(activeOrPaused?.id).toBe(run1.id);
    expect(activeOrPaused?.status).toBe('paused');

    const whilePaused = await repo.startRun({
      id: 'run-b',
      profileId: profile.id,
      missionId: 'M02',
      packVersion: '1.0.0',
      sessionId,
      seed: 20,
      nowIso: NOW_ISO,
    });
    expect(whilePaused.id).toBe(run1.id);

    // Completing run1 allows starting run-b
    await repo.setRunStatus(run1.id, 'completed', NOW_ISO);
    const run2 = await repo.startRun({
      id: 'run-b',
      profileId: profile.id,
      missionId: 'M02',
      packVersion: '1.0.0',
      sessionId,
      seed: 20,
      nowIso: NOW_ISO,
    });
    expect(run2.id).toBe('run-b');
    expect(run2.status).toBe('active');
  });

  it('simulateAbortedTransaction aborts cleanly and preserves prior state', async () => {
    const { repo } = createRepo();
    const { profile, sessionId } = await seedProfileAndSession(repo);
    const run = await repo.startRun({
      id: 'run-abort',
      profileId: profile.id,
      missionId: 'M01',
      packVersion: '1.0.0',
      sessionId,
      seed: 7,
      nowIso: NOW_ISO,
    });

    await repo.commitAttemptAtomic({
      runId: run.id,
      itemId: 'item-1',
      wordId: 'W001',
      skill: 'listening',
      ordinal: 1,
      selectedOptionId: 'opt-1',
      correct: true,
      assistance: 'none',
      firstAttempt: true,
      activeMs: 400,
      localDay: LOCAL_DAY,
      nowIso: NOW_ISO,
      totalSteps: 3,
    });

    const beforeSnap = await repo.readExportSnapshot();
    const aborted = await repo.simulateAbortedTransaction(run.id, 'item-x');
    expect(aborted).toBe(true);

    const afterSnap = await repo.readExportSnapshot();
    expect(afterSnap?.attempts).toEqual(beforeSnap?.attempts);
    expect(afterSnap?.runs).toEqual(beforeSnap?.runs);
  });
});

describe('T-DATA02: Backup export, validation, import PIN semantics, and profile deletion', () => {
  it('exportBackupEnvelope strips PIN fields and computes a valid SHA-256 checksum', async () => {
    const { repo } = createRepo();
    const { profile, sessionId } = await seedProfileAndSession(repo, { pin: '4321' });
    const run = await repo.startRun({
      id: 'run-exp',
      profileId: profile.id,
      missionId: 'M01',
      packVersion: '1.0.0',
      sessionId,
      seed: 5,
      nowIso: NOW_ISO,
    });
    await repo.commitAttemptAtomic({
      runId: run.id,
      itemId: 'item-1',
      wordId: 'W001',
      skill: 'listening',
      ordinal: 1,
      selectedOptionId: 'opt-1',
      correct: true,
      assistance: 'none',
      firstAttempt: true,
      activeMs: 500,
      localDay: LOCAL_DAY,
      nowIso: NOW_ISO,
      totalSteps: 1,
      rewardId: 'badge-1',
    });

    const envelope = await exportBackupEnvelope(repo);
    const settingsObj = envelope.data.settings as unknown as Record<string, unknown>;
    expect('pinHash' in settingsObj).toBe(false);
    expect('pinSalt' in settingsObj).toBe(false);
    expect('pinParams' in settingsObj).toBe(false);

    const raw = JSON.stringify(envelope);
    expect(raw).not.toContain('pinHash');
    expect(raw).not.toContain('pinSalt');
    expect(raw).not.toContain('pinParams');

    const recomputed = await sha256HexString(canonicalStringify(envelope.data));
    expect(envelope.checksum).toBe(recomputed);
    expect(await repo.getMetadata('lastBackupAt')).toBe(envelope.exportedAt);
  });

  it('parseAndValidateBackup accepts valid backup and rejects >10MB, bad checksum, and malformed JSON', async () => {
    const { repo } = createRepo();
    await seedProfileAndSession(repo);
    const envelope = await exportBackupEnvelope(repo);
    const validRaw = JSON.stringify(envelope);

    const okRes = await parseAndValidateBackup(validRaw);
    expect(okRes.ok).toBe(true);
    if (okRes.ok) {
      expect(okRes.preview.valid).toBe(true);
      expect(okRes.preview.profileNickname).toBe('Piper');
    }

    // > 10MB
    const oversized = ' '.repeat(BACKUP_MAX_BYTES + 1);
    const sizeRes = await parseAndValidateBackup(oversized);
    expect(sizeRes.ok).toBe(false);
    expect(sizeRes.preview.error).toContain('10 MB');

    // Malformed JSON
    const malformedRes = await parseAndValidateBackup('{not-valid-json');
    expect(malformedRes.ok).toBe(false);
    expect(malformedRes.preview.error).toContain('malformado');

    // Bad checksum (tampered data)
    const tampered = {
      ...envelope,
      data: {
        ...envelope.data,
        profile: { ...envelope.data.profile, nickname: 'Tampered' },
      },
    };
    const checksumRes = await parseAndValidateBackup(JSON.stringify(tampered));
    expect(checksumRes.ok).toBe(false);
    expect(checksumRes.preview.error).toContain('Checksum');
  });

  it('importBackupValidated preserves device PIN on existing device and leaves DB untouched on invalid input', async () => {
    // Source repo generates backup
    const { repo: sourceRepo } = createRepo();
    await seedProfileAndSession(sourceRepo, { pin: '1111', profileId: 'p-src', nickname: 'Nova' });
    const backupText = JSON.stringify(await exportBackupEnvelope(sourceRepo));

    // Target existing device with PIN '9876'
    const { repo: targetRepo } = createRepo();
    await seedProfileAndSession(targetRepo, { pin: '9876', profileId: 'p-old', nickname: 'Existing' });

    // Invalid input (bad JSON) leaves existing DB untouched
    const invalidRes = await importBackupValidated(targetRepo, '{broken', { confirm: true });
    expect(invalidRes.ok).toBe(false);
    const afterInvalid = await targetRepo.getPrimaryProfile();
    expect(afterInvalid?.profile.id).toBe('p-old');
    expect(afterInvalid?.profile.nickname).toBe('Existing');

    // Unconfirmed import leaves existing DB untouched
    const unconfirmedRes = await importBackupValidated(targetRepo, backupText, { confirm: false });
    expect(unconfirmedRes.ok).toBe(false);
    expect((await targetRepo.getPrimaryProfile())?.profile.id).toBe('p-old');

    // Confirmed import replaces profile with backup's profile while preserving device PIN '9876'
    const importRes = await importBackupValidated(targetRepo, backupText, { confirm: true });
    expect(importRes.ok).toBe(true);

    const restored = await targetRepo.getPrimaryProfile();
    expect(restored?.profile.id).toBe('p-src');
    expect(restored?.profile.nickname).toBe('Nova');

    const creds = await targetRepo.getExistingPinCredentials();
    expect(creds).not.toBeNull();
    expect(await verifyPinHash('9876', creds!.pinHash, creds!.pinSalt, creds!.pinParams)).toBe(true);
    expect(await verifyPinHash('1111', creds!.pinHash, creds!.pinSalt, creds!.pinParams)).toBe(false);
  });

  it('importBackupValidated requires a new PIN on a clean device', async () => {
    const { repo: sourceRepo } = createRepo();
    await seedProfileAndSession(sourceRepo, { pin: '2468', nickname: 'Kite' });
    const backupText = JSON.stringify(await exportBackupEnvelope(sourceRepo));

    const { repo: cleanRepo } = createRepo();
    const missingPin = await importBackupValidated(cleanRepo, backupText, { confirm: true });
    expect(missingPin.ok).toBe(false);
    expect(await cleanRepo.getPrimaryProfile()).toBeNull();

    const withNewPin = await importBackupValidated(cleanRepo, backupText, {
      confirm: true,
      newPinIfNoDeviceProfile: '5555',
    });
    expect(withNewPin.ok).toBe(true);
    const creds = await cleanRepo.getExistingPinCredentials();
    expect(creds).not.toBeNull();
    expect(await verifyPinHash('5555', creds!.pinHash, creds!.pinSalt, creds!.pinParams)).toBe(true);
  });

  it('deleteProfileAtomic clears all profile-scoped stores while keeping non-profile pack metadata', async () => {
    const { repo } = createRepo();
    const { profile, sessionId } = await seedProfileAndSession(repo);
    await repo.savePackRecord(
      {
        version: '1.0.0',
        manifestHash: 'b'.repeat(64),
        state: 'ready',
        cachedAt: NOW_ISO,
        byteSize: 2048,
        schemaVersion: 1,
      },
      { activate: true }
    );
    const run = await repo.startRun({
      id: 'run-del',
      profileId: profile.id,
      missionId: 'M01',
      packVersion: '1.0.0',
      sessionId,
      seed: 3,
      nowIso: NOW_ISO,
    });
    await repo.commitAttemptAtomic({
      runId: run.id,
      itemId: 'item-1',
      wordId: 'W001',
      skill: 'listening',
      ordinal: 1,
      selectedOptionId: 'opt-a',
      correct: true,
      assistance: 'none',
      firstAttempt: true,
      activeMs: 450,
      localDay: LOCAL_DAY,
      nowIso: NOW_ISO,
      totalSteps: 1,
      rewardId: 'badge-del',
    });

    await repo.deleteProfileAtomic();

    expect(await repo.getPrimaryProfile()).toBeNull();
    expect(await repo.readExportSnapshot()).toBeNull();
    expect(await repo.getExistingPinCredentials()).toBeNull();
    expect(await repo.getActiveRun(profile.id)).toBeNull();
    // Non-profile stores remain intact
    expect(await repo.getMetadata('activePack')).toBe('1.0.0');
    expect((await repo.getPackRecord('1.0.0'))?.state).toBe('ready');
  });
});

describe('T-DATA03: Schema v1->v2 upgrade and backup restore after simulated data wipe', () => {
  it('upgradeV1ToV2Fixture upgrades schema v1->v2 preserving all profiles, runs, and attempts', async () => {
    const { repo } = createRepo();
    const { profile, sessionId } = await seedProfileAndSession(repo, { nickname: 'Sunny' });
    const run = await repo.startRun({
      id: 'run-v1',
      profileId: profile.id,
      missionId: 'M01',
      packVersion: '1.0.0',
      sessionId,
      seed: 9,
      nowIso: NOW_ISO,
    });
    await repo.commitAttemptAtomic({
      runId: run.id,
      itemId: 'item-1',
      wordId: 'W001',
      skill: 'listening',
      ordinal: 1,
      selectedOptionId: 'opt-1',
      correct: true,
      assistance: 'none',
      firstAttempt: true,
      activeMs: 500,
      localDay: LOCAL_DAY,
      nowIso: NOW_ISO,
      totalSteps: 3,
    });
    await repo.commitAttemptAtomic({
      runId: run.id,
      itemId: 'item-2',
      wordId: 'W002',
      skill: 'reading',
      ordinal: 2,
      selectedOptionId: 'opt-2',
      correct: true,
      assistance: 'none',
      firstAttempt: true,
      activeMs: 650,
      localDay: LOCAL_DAY,
      nowIso: NOW_ISO,
      totalSteps: 3,
    });

    const migration = await repo.upgradeV1ToV2Fixture();
    expect(migration).toEqual({
      schemaVersion: 2,
      preservedProfiles: 1,
      preservedRuns: 1,
      preservedAttempts: 2,
    });

    expect(await repo.getMetadata('schemaVersion')).toBe(2);
    const snapAfterUpgrade = await repo.readExportSnapshot();
    expect(snapAfterUpgrade?.profile.id).toBe(profile.id);
    expect(snapAfterUpgrade?.profile.nickname).toBe('Sunny');
    expect(snapAfterUpgrade?.runs).toHaveLength(1);
    expect(snapAfterUpgrade?.runs[0].stepIndex).toBe(2);
    expect(snapAfterUpgrade?.attempts).toHaveLength(2);
  });

  it('restores complete learning state from backup after a simulated data wipe', async () => {
    const { repo } = createRepo();
    const { profile, sessionId } = await seedProfileAndSession(repo, { pin: '1357', nickname: 'Star' });
    const run = await repo.startRun({
      id: 'run-wipe',
      profileId: profile.id,
      missionId: 'M01',
      packVersion: '1.0.0',
      sessionId,
      seed: 12,
      nowIso: NOW_ISO,
    });
    await repo.commitAttemptAtomic({
      runId: run.id,
      itemId: 'item-1',
      wordId: 'W001',
      skill: 'recall',
      ordinal: 1,
      selectedOptionId: 'opt-1',
      correct: true,
      assistance: 'none',
      firstAttempt: true,
      activeMs: 700,
      localDay: LOCAL_DAY,
      nowIso: NOW_ISO,
      totalSteps: 1,
      rewardId: 'badge-star',
    });

    const exportedRaw = JSON.stringify(await exportBackupEnvelope(repo));

    // Simulated total data wipe (new blank IndexedDB instance)
    const { repo: wipedRepo } = createRepo();
    expect(await wipedRepo.getPrimaryProfile()).toBeNull();

    const restoreRes = await importBackupValidated(wipedRepo, exportedRaw, {
      confirm: true,
      newPinIfNoDeviceProfile: '2468',
    });
    expect(restoreRes.ok).toBe(true);

    const restoredSnap = await wipedRepo.readExportSnapshot();
    expect(restoredSnap?.profile.id).toBe(profile.id);
    expect(restoredSnap?.profile.nickname).toBe('Star');
    expect(restoredSnap?.sessions).toHaveLength(1);
    expect(restoredSnap?.runs).toHaveLength(1);
    expect(restoredSnap?.attempts).toHaveLength(1);
    expect(restoredSnap?.completions).toHaveLength(1);
    expect(restoredSnap?.rewards).toHaveLength(1);

    const creds = await wipedRepo.getExistingPinCredentials();
    expect(creds).not.toBeNull();
    expect(await verifyPinHash('2468', creds!.pinHash, creds!.pinSalt, creds!.pinParams)).toBe(true);
  });
});

describe('DomesticPinGate & pinCrypto', () => {
  it('derives and verifies 4-to-8 digit PINs and rejects invalid formats', async () => {
    await expect(derivePinHash('123')).rejects.toThrow();
    await expect(derivePinHash('123456789')).rejects.toThrow();
    await expect(derivePinHash('12ab')).rejects.toThrow();

    const creds = await derivePinHash('2580', new Uint8Array(16).fill(3), 1_000);
    expect(creds.pinParams).toEqual({ algorithm: 'PBKDF2', hash: 'SHA-256', iterations: 1_000 });
    expect(await verifyPinHash('2580', creds.pinHash, creds.pinSalt, creds.pinParams)).toBe(true);
    expect(await verifyPinHash('0000', creds.pinHash, creds.pinSalt, creds.pinParams)).toBe(false);
    expect(await verifyPinHash('bad!', creds.pinHash, creds.pinSalt, creds.pinParams)).toBe(false);
  });

  it('triggers 30s cooldown after 5 wrong attempts, enforces 5min expiry, and supports lock()', async () => {
    const stored = await derivePinHash('1234', new Uint8Array(16).fill(5), 1_000);
    const gate = new DomesticPinGate();
    const t0 = 1_000_000;

    expect(gate.isUnlocked(t0)).toBe(false);
    expect(gate.remainingCooldownSec(t0)).toBe(0);

    // 4 wrong attempts without cooldown
    for (let i = 1; i <= 4; i += 1) {
      const res = await gate.attemptUnlock('9999', stored, t0 + i * 100);
      expect(res.ok).toBe(false);
      if (!res.ok) {
        expect(res.cooldownSec).toBe(0);
      }
    }

    // 5th wrong attempt triggers 30s cooldown
    const tCooldownStart = t0 + 500;
    const fifth = await gate.attemptUnlock('9999', stored, tCooldownStart);
    expect(fifth.ok).toBe(false);
    if (!fifth.ok) {
      expect(fifth.cooldownSec).toBe(30);
    }
    expect(gate.remainingCooldownSec(tCooldownStart)).toBe(30);

    // Correct PIN during cooldown is still blocked
    const blocked = await gate.attemptUnlock('1234', stored, tCooldownStart + 10_000);
    expect(blocked.ok).toBe(false);
    if (!blocked.ok) {
      expect(blocked.cooldownSec).toBe(20);
    }

    // After 30s cooldown expires, correct PIN unlocks for 5 minutes
    const tUnlocked = tCooldownStart + 30_000;
    expect(gate.remainingCooldownSec(tUnlocked)).toBe(0);
    const unlocked = await gate.attemptUnlock('1234', stored, tUnlocked);
    expect(unlocked).toEqual({ ok: true });
    expect(gate.isUnlocked(tUnlocked)).toBe(true);
    expect(gate.isUnlocked(tUnlocked + 4 * 60_000)).toBe(true);
    expect(gate.isUnlocked(tUnlocked + 5 * 60_000)).toBe(false);

    // touchActivity extends the 5-minute window
    const tTouch = tUnlocked + 2 * 60_000;
    gate.touchActivity(tTouch);
    expect(gate.isUnlocked(tUnlocked + 6 * 60_000)).toBe(true);
    expect(gate.isUnlocked(tTouch + 5 * 60_000)).toBe(false);

    // lock() immediately revokes unlock state
    gate.lock();
    expect(gate.isUnlocked(tTouch + 1_000)).toBe(false);
  });
});

describe('CR-05 prática e checkpoint', () => {
  it('salva prática e história juntos e restaura o backup sem duplicar', async () => {
    const { repo } = createRepo();
    const { profile, sessionId } = await seedProfileAndSession(repo);
    const params = {
      id: 'practice-test-1', profileId: profile.id, sessionId, itemId: 'city-find',
      wordId: 'W010', skill: 'listening' as const, contextId: 'city-station-find',
      selectedOptionId: 'blue', correct: true, assistance: 'none' as const,
      firstAttempt: true, localDay: LOCAL_DAY, nowIso: NOW_ISO, checkpoint: '{"version":1}',
    };
    await repo.recordPracticeAtomic(params);
    await repo.recordPracticeAtomic(params);
    const snapshot = await repo.readExportSnapshot();
    expect(snapshot?.attempts).toHaveLength(1);
    expect(snapshot?.mastery).toHaveLength(1);
    expect(await repo.getMetadata('cityAdventure')).toBe(params.checkpoint);
    const backup = await exportBackupEnvelope(repo);
    expect((await parseAndValidateBackup(JSON.stringify(backup))).ok).toBe(true);
    await repo.deleteProfileAtomic();
    expect(await repo.getMetadata('cityAdventure')).toBeNull();
  });
});
