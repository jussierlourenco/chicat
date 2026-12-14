import type {
  AssistanceKind,
  AttemptRecord,
  BackupDataPayload,
  BackupEnvelope,
  LearnerLevel,
  MasteryState,
  PackManifest,
  ProfileRecord,
  RunStatus,
  SessionState,
  SettingsRecord,
  SkillKind,
  SupportLanguage,
} from './types';

export const BACKUP_MAX_BYTES = 10 * 1024 * 1024;
export const BACKUP_ENVELOPE_VERSION = 1;
export const SCHEMA_VERSION = 1;
export const ENGINE_VERSION = '1.0.0';

const LEVELS = new Set<LearnerLevel>(['intro', 'basic', 'advanced']);
const SUPPORTS = new Set<SupportLanguage>(['auto', 'pt', 'en']);
const SKILLS = new Set<SkillKind>(['listening', 'reading', 'recall']);
const ASSISTANCES = new Set<AssistanceKind>(['none', 'hint', 'reveal']);
const SESSION_STATES = new Set<SessionState>(['active', 'paused', 'ended']);
const RUN_STATUSES = new Set<RunStatus>(['active', 'paused', 'completed']);
const MASTERY_STATES = new Set<MasteryState>(['presented', 'practicing', 'consolidated']);

const DANGEROUS_KEYS = new Set(['__proto__', 'constructor', 'prototype']);
const DANGEROUS_TEXT_RE = /<\s*script|javascript:|onerror\s*=|onload\s*=|eval\s*\(/i;
const DAY_RE = /^\d{4}-\d{2}-\d{2}$/;

export function computeAttemptId(runId: string, itemId: string, ordinal: number): string {
  return `${runId}:${itemId}:${ordinal}`;
}

export function isSafeString(val: unknown, maxLen = 256): val is string {
  return typeof val === 'string' && val.length <= maxLen && !DANGEROUS_TEXT_RE.test(val);
}

export function isNonNegativeInt(val: unknown): val is number {
  return typeof val === 'number' && Number.isInteger(val) && val >= 0;
}

export function isIsoString(val: unknown): val is string {
  return typeof val === 'string' && !Number.isNaN(Date.parse(val));
}

export function canonicalStringify(value: unknown): string {
  if (value === null || typeof value !== 'object') {
    return JSON.stringify(value);
  }
  if (Array.isArray(value)) {
    return `[${value.map((item) => canonicalStringify(item)).join(',')}]`;
  }
  const obj = value as Record<string, unknown>;
  const keys = Object.keys(obj)
    .filter((k) => obj[k] !== undefined)
    .sort();
  const entries = keys.map((k) => `${JSON.stringify(k)}:${canonicalStringify(obj[k])}`);
  return `{${entries.join(',')}}`;
}

export function hasOnlyAllowedKeys(obj: Record<string, unknown>, allowed: readonly string[]): boolean {
  const allowedSet = new Set(allowed);
  for (const key of Object.keys(obj)) {
    if (DANGEROUS_KEYS.has(key) || !allowedSet.has(key)) {
      return false;
    }
  }
  return true;
}

export function scanTreeForUnsafeContent(node: unknown): string | null {
  if (typeof node === 'string') {
    if (DANGEROUS_TEXT_RE.test(node)) {
      return 'Executable or script-like string rejected';
    }
    return null;
  }
  if (!node || typeof node !== 'object') return null;
  if (Array.isArray(node)) {
    for (const item of node) {
      const err = scanTreeForUnsafeContent(item);
      if (err) return err;
    }
    return null;
  }
  for (const key of Object.keys(node as Record<string, unknown>)) {
    if (DANGEROUS_KEYS.has(key)) {
      return `Forbidden key ${key}`;
    }
    const err = scanTreeForUnsafeContent((node as Record<string, unknown>)[key]);
    if (err) return err;
  }
  return null;
}

export function validateProfile(p: unknown): p is ProfileRecord {
  if (!p || typeof p !== 'object' || Array.isArray(p)) return false;
  const obj = p as Record<string, unknown>;
  if (!hasOnlyAllowedKeys(obj, ['id', 'nickname', 'avatarId', 'createdAt', 'level'])) return false;
  if (!isSafeString(obj.id, 64) || obj.id.length === 0) return false;
  if (obj.nickname !== undefined && (!isSafeString(obj.nickname, 24) || obj.nickname.trim().length === 0)) {
    return false;
  }
  if (!isSafeString(obj.avatarId, 40) || obj.avatarId.length === 0) return false;
  if (!isIsoString(obj.createdAt)) return false;
  if (typeof obj.level !== 'string' || !LEVELS.has(obj.level as LearnerLevel)) return false;
  return true;
}

export function validateSettingsBounds(s: Partial<SettingsRecord>): boolean {
  for (const vol of [s.voiceVolume, s.musicVolume, s.sfxVolume]) {
    if (typeof vol !== 'number' || Number.isNaN(vol) || vol < 0 || vol > 1) return false;
  }
  if (typeof s.reducedMotion !== 'boolean') return false;
  if (!s.support || !SUPPORTS.has(s.support)) return false;
  if (typeof s.sessionMinutes !== 'number' || !Number.isInteger(s.sessionMinutes) || s.sessionMinutes < 5 || s.sessionMinutes > 30) {
    return false;
  }
  if (!isSafeString(s.timezone, 80) || s.timezone.length === 0) return false;
  return true;
}

export function validatePackManifest(manifest: unknown): manifest is PackManifest {
  if (!manifest || typeof manifest !== 'object') return false;
  const candidate = manifest as Partial<PackManifest>;
  if (!isSafeString(candidate.version, 32) || candidate.version.length === 0) return false;
  if (!isNonNegativeInt(candidate.schemaVersion)) return false;
  if (!Array.isArray(candidate.assets) || candidate.assets.length === 0) return false;

  const seen = new Set<string>();
  for (const asset of candidate.assets) {
    if (!asset || typeof asset !== 'object') return false;
    if (!isSafeString(asset.id, 64) || asset.id.length === 0 || seen.has(asset.id)) return false;
    seen.add(asset.id);
    if (!isSafeString(asset.path, 200) || !asset.path.startsWith(`/packs/${candidate.version}/`)) return false;
    if (typeof asset.sha256 !== 'string' || !/^[a-f0-9]{64}$/.test(asset.sha256)) return false;
    if (!isNonNegativeInt(asset.bytes) || asset.bytes === 0) return false;
    if (!isSafeString(asset.mime, 80) || asset.mime.length === 0) return false;
    if (!isSafeString(asset.provenanceId, 80) || asset.provenanceId.length === 0) return false;
  }
  return true;
}

export function validateBackupEnvelopeStructure(raw: unknown): { ok: true; envelope: BackupEnvelope } | { ok: false; error: string } {
  const safetyErr = scanTreeForUnsafeContent(raw);
  if (safetyErr) return { ok: false, error: safetyErr };

  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return { ok: false, error: 'Envelope JSON inválido' };
  }
  const env = raw as Record<string, unknown>;
  if (!hasOnlyAllowedKeys(env, ['version', 'schemaVersion', 'exportedAt', 'checksum', 'data'])) {
    return { ok: false, error: 'Campos inesperados no envelope de backup' };
  }
  if (env.version !== BACKUP_ENVELOPE_VERSION || env.schemaVersion !== SCHEMA_VERSION) {
    return { ok: false, error: 'Versão ou schemaVersion incompatível' };
  }
  if (!isIsoString(env.exportedAt)) {
    return { ok: false, error: 'Data exportedAt inválida' };
  }
  if (typeof env.checksum !== 'string' || !/^[a-f0-9]{64}$/.test(env.checksum)) {
    return { ok: false, error: 'Checksum SHA-256 inválido' };
  }

  const data = env.data;
  if (!data || typeof data !== 'object' || Array.isArray(data)) {
    return { ok: false, error: 'Payload data ausente' };
  }
  const payload = data as Record<string, unknown>;
  if (
    !hasOnlyAllowedKeys(payload, [
      'profile',
      'settings',
      'sessions',
      'runs',
      'attempts',
      'mastery',
      'completions',
      'rewards',
      'metadata',
    ])
  ) {
    return { ok: false, error: 'Campos inesperados em data' };
  }

  if (!validateProfile(payload.profile)) {
    return { ok: false, error: 'Perfil inválido no backup' };
  }
  const profileId = payload.profile.id;

  const settings = payload.settings as Record<string, unknown> | undefined;
  if (
    !settings ||
    typeof settings !== 'object' ||
    Array.isArray(settings) ||
    !hasOnlyAllowedKeys(settings, [
      'profileId',
      'voiceVolume',
      'musicVolume',
      'sfxVolume',
      'reducedMotion',
      'support',
      'sessionMinutes',
      'timezone',
      'updatedAt',
    ])
  ) {
    return { ok: false, error: 'Configurações inválidas ou com campos proibidos (PIN não permitido no backup)' };
  }
  if (settings.profileId !== profileId || !isIsoString(settings.updatedAt) || !validateSettingsBounds(settings as Partial<SettingsRecord>)) {
    return { ok: false, error: 'Configurações inconsistentes com perfil ou limites' };
  }

  for (const arrKey of ['sessions', 'runs', 'attempts', 'mastery', 'completions', 'rewards', 'metadata'] as const) {
    if (!Array.isArray(payload[arrKey])) {
      return { ok: false, error: `Lista ${arrKey} inválida` };
    }
  }

  const typed = payload as unknown as BackupDataPayload;
  const sessionIds = new Set<string>();
  for (const s of typed.sessions) {
    if (
      !s ||
      typeof s !== 'object' ||
      !hasOnlyAllowedKeys(s as unknown as Record<string, unknown>, ['id', 'profileId', 'startedAt', 'lastActiveAt', 'activeMs', 'endedAt', 'state']) ||
      !isSafeString(s.id, 64) ||
      s.profileId !== profileId ||
      !isIsoString(s.startedAt) ||
      !isIsoString(s.lastActiveAt) ||
      !isNonNegativeInt(s.activeMs) ||
      (s.endedAt !== undefined && !isIsoString(s.endedAt)) ||
      !SESSION_STATES.has(s.state)
    ) {
      return { ok: false, error: 'Sessão inválida no backup' };
    }
    sessionIds.add(s.id);
  }

  const runIds = new Set<string>();
  let activeRunsCount = 0;
  for (const r of typed.runs) {
    if (
      !r ||
      typeof r !== 'object' ||
      !hasOnlyAllowedKeys(r as unknown as Record<string, unknown>, [
        'id',
        'profileId',
        'missionId',
        'packVersion',
        'sessionId',
        'stepIndex',
        'nextAttemptOrdinal',
        'status',
        'seed',
        'updatedAt',
      ]) ||
      !isSafeString(r.id, 64) ||
      r.profileId !== profileId ||
      !sessionIds.has(r.sessionId) ||
      !isSafeString(r.missionId, 32) ||
      !isSafeString(r.packVersion, 32) ||
      !isNonNegativeInt(r.stepIndex) ||
      !isNonNegativeInt(r.nextAttemptOrdinal) ||
      !RUN_STATUSES.has(r.status) ||
      !isNonNegativeInt(r.seed) ||
      !isIsoString(r.updatedAt)
    ) {
      return { ok: false, error: 'Run inválida ou órfã no backup' };
    }
    if (r.status === 'active') activeRunsCount += 1;
    runIds.add(r.id);
  }
  if (activeRunsCount > 1) {
    return { ok: false, error: 'Backup viola regra de no máximo um run ativo por perfil' };
  }

  for (const a of typed.attempts) {
    if (
      !a ||
      typeof a !== 'object' ||
      !hasOnlyAllowedKeys(a as unknown as Record<string, unknown>, [
        'id',
        'profileId',
        'runId',
        'sessionId',
        'itemId',
        'wordId',
        'skill',
        'selectedOptionId',
        'correct',
        'assistance',
        'firstAttempt',
        'occurredAt',
        'localDay',
        'activeMs',
        'engineVersion',
      ]) ||
      a.profileId !== profileId ||
      !runIds.has(a.runId) ||
      !sessionIds.has(a.sessionId) ||
      a.id !== computeAttemptId(a.runId, a.itemId, extractOrdinal(a.id)) ||
      extractOrdinal(a.id) < 1 ||
      !SKILLS.has(a.skill) ||
      !ASSISTANCES.has(a.assistance) ||
      typeof a.correct !== 'boolean' ||
      typeof a.firstAttempt !== 'boolean' ||
      !isIsoString(a.occurredAt) ||
      !DAY_RE.test(a.localDay) ||
      !isNonNegativeInt(a.activeMs)
    ) {
      return { ok: false, error: 'Attempt inválido ou com referência quebrada no backup' };
    }
  }

  for (const m of typed.mastery) {
    if (
      !m ||
      typeof m !== 'object' ||
      !hasOnlyAllowedKeys(m as unknown as Record<string, unknown>, [
        'profileId',
        'wordId',
        'skill',
        'stage',
        'dueDay',
        'independentSuccessCount',
        'lastEvidenceDay',
        'lastContextId',
        'eligibleContextIds',
        'lastAttemptAt',
        'state',
      ]) ||
      m.profileId !== profileId ||
      !SKILLS.has(m.skill) ||
      !isNonNegativeInt(m.stage) ||
      m.stage > 5 ||
      !DAY_RE.test(m.dueDay) ||
      !isNonNegativeInt(m.independentSuccessCount) ||
      !MASTERY_STATES.has(m.state) ||
      !isIsoString(m.lastAttemptAt)
    ) {
      return { ok: false, error: 'Mastery inválida no backup' };
    }
  }

  for (const c of typed.completions) {
    if (
      !c ||
      typeof c !== 'object' ||
      !hasOnlyAllowedKeys(c as unknown as Record<string, unknown>, ['profileId', 'missionId', 'completedAt', 'firstRunId', 'packVersion']) ||
      c.profileId !== profileId ||
      !runIds.has(c.firstRunId) ||
      !isIsoString(c.completedAt)
    ) {
      return { ok: false, error: 'Completion inválida no backup' };
    }
  }

  for (const rw of typed.rewards) {
    if (
      !rw ||
      typeof rw !== 'object' ||
      !hasOnlyAllowedKeys(rw as unknown as Record<string, unknown>, ['profileId', 'rewardId', 'sourceMissionId', 'earnedAt', 'equipped']) ||
      rw.profileId !== profileId ||
      typeof rw.equipped !== 'boolean' ||
      !isIsoString(rw.earnedAt)
    ) {
      return { ok: false, error: 'Reward inválida no backup' };
    }
  }

  return { ok: true, envelope: env as unknown as BackupEnvelope };
}

function extractOrdinal(attemptId: string): number {
  const parts = attemptId.split(':');
  const last = Number(parts[parts.length - 1]);
  return Number.isInteger(last) ? last : -1;
}

export function evaluateAttemptIdempotency(
  existing: AttemptRecord | undefined,
  candidate: AttemptRecord
): 'new' | 'idempotent' | 'conflict' {
  if (!existing) return 'new';
  if (
    existing.profileId === candidate.profileId &&
    existing.runId === candidate.runId &&
    existing.itemId === candidate.itemId &&
    existing.wordId === candidate.wordId &&
    existing.skill === candidate.skill &&
    existing.selectedOptionId === candidate.selectedOptionId &&
    existing.correct === candidate.correct &&
    existing.assistance === candidate.assistance
  ) {
    return 'idempotent';
  }
  return 'conflict';
}
