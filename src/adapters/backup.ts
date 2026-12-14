import type {
  BackupDataPayload,
  BackupEnvelope,
  BackupPreview,
  PinParams,
} from '@/domain/types';
import {
  BACKUP_ENVELOPE_VERSION,
  BACKUP_MAX_BYTES,
  SCHEMA_VERSION,
  canonicalStringify,
  validateBackupEnvelopeStructure,
} from '@/domain/validation';
import { derivePinHash } from '@/adapters/pinCrypto';
import type { AppIdbRepository } from '@/adapters/idb';

export async function sha256HexString(text: string): Promise<string> {
  const bytes = new TextEncoder().encode(text);
  const digest = await crypto.subtle.digest('SHA-256', bytes);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

export async function exportBackupEnvelope(repo: AppIdbRepository): Promise<BackupEnvelope> {
  const snapshot = await repo.readExportSnapshot();
  if (!snapshot) {
    throw new Error('Nenhum perfil local para exportar.');
  }

  // Strip PIN hash/salt/params explicitly before serialization
  const { pinHash: _h, pinSalt: _s, pinParams: _p, ...safeSettings } = snapshot.settings;
  void _h;
  void _s;
  void _p;

  const data: BackupDataPayload = {
    profile: snapshot.profile,
    settings: safeSettings,
    sessions: snapshot.sessions,
    runs: snapshot.runs,
    attempts: snapshot.attempts,
    mastery: snapshot.mastery,
    completions: snapshot.completions,
    rewards: snapshot.rewards,
    metadata: snapshot.metadata,
  };

  const checksum = await sha256HexString(canonicalStringify(data));
  const exportedAt = new Date().toISOString();
  await repo.setMetadata('lastBackupAt', exportedAt);

  return {
    version: BACKUP_ENVELOPE_VERSION,
    schemaVersion: SCHEMA_VERSION,
    exportedAt,
    checksum,
    data,
  };
}

export async function parseAndValidateBackup(
  rawText: string
): Promise<{ ok: true; envelope: BackupEnvelope; preview: BackupPreview } | { ok: false; preview: BackupPreview }> {
  const byteLength = new TextEncoder().encode(rawText).byteLength;
  if (byteLength > BACKUP_MAX_BYTES) {
    return {
      ok: false,
      preview: { valid: false, error: 'Arquivo excede o limite de 10 MB.' },
    };
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(rawText);
  } catch {
    return {
      ok: false,
      preview: { valid: false, error: 'JSON malformado.' },
    };
  }

  const structCheck = validateBackupEnvelopeStructure(parsed);
  if (!structCheck.ok) {
    return {
      ok: false,
      preview: { valid: false, error: structCheck.error },
    };
  }

  const expectedChecksum = await sha256HexString(canonicalStringify(structCheck.envelope.data));
  if (expectedChecksum !== structCheck.envelope.checksum) {
    return {
      ok: false,
      preview: { valid: false, error: 'Checksum SHA-256 inválido — arquivo alterado ou corrompido.' },
    };
  }

  const d = structCheck.envelope.data;
  return {
    ok: true,
    envelope: structCheck.envelope,
    preview: {
      valid: true,
      profileNickname: d.profile.nickname,
      level: d.profile.level,
      exportedAt: structCheck.envelope.exportedAt,
      counts: {
        sessions: d.sessions.length,
        runs: d.runs.length,
        attempts: d.attempts.length,
        mastery: d.mastery.length,
        completions: d.completions.length,
        rewards: d.rewards.length,
      },
    },
  };
}

export async function importBackupValidated(
  repo: AppIdbRepository,
  rawText: string,
  options: { confirm: boolean; newPinIfNoDeviceProfile?: string }
): Promise<{ ok: true; preview: BackupPreview } | { ok: false; error: string }> {
  if (!options.confirm) {
    return { ok: false, error: 'Confirmação adulta obrigatória antes de restaurar backup.' };
  }

  const check = await parseAndValidateBackup(rawText);
  if (!check.ok) {
    return { ok: false, error: check.preview.error ?? 'Backup inválido' };
  }

  const existingPin = await repo.getExistingPinCredentials();
  let devicePin: { pinHash: string; pinSalt: string; pinParams: PinParams };
  if (existingPin) {
    devicePin = existingPin;
  } else {
    if (!options.newPinIfNoDeviceProfile) {
      return { ok: false, error: 'Defina um PIN local para concluir a restauração em dispositivo novo.' };
    }
    devicePin = await derivePinHash(options.newPinIfNoDeviceProfile);
  }

  await repo.replaceAllFromBackupAtomic(check.envelope.data, devicePin);
  return { ok: true, preview: check.preview };
}
