import type { PackManifest, PocAttempt, PocRun } from './pocTypes';

export function computeAttemptId(runId: string, itemId: string, ordinal: number): string {
  return `${runId}:${itemId}:${ordinal}`;
}

export function validatePackManifest(manifest: unknown): manifest is PackManifest {
  if (!manifest || typeof manifest !== 'object') return false;
  const candidate = manifest as Partial<PackManifest>;
  if (typeof candidate.version !== 'string' || candidate.version.length === 0) return false;
  if (typeof candidate.schemaVersion !== 'number' || !Number.isInteger(candidate.schemaVersion)) return false;
  if (!Array.isArray(candidate.assets) || candidate.assets.length === 0) return false;

  const seen = new Set<string>();
  for (const asset of candidate.assets) {
    if (!asset || typeof asset !== 'object') return false;
    if (typeof asset.id !== 'string' || asset.id.length === 0 || seen.has(asset.id)) return false;
    seen.add(asset.id);
    if (typeof asset.path !== 'string' || !asset.path.startsWith('/packs/')) return false;
    if (typeof asset.sha256 !== 'string' || !/^[a-f0-9]{64}$/.test(asset.sha256)) return false;
    if (typeof asset.bytes !== 'number' || asset.bytes <= 0) return false;
    if (typeof asset.mime !== 'string' || asset.mime.length === 0) return false;
    if (typeof asset.provenanceId !== 'string' || asset.provenanceId.length === 0) return false;
  }
  return true;
}

export function evaluateAttemptIdempotency(
  existing: PocAttempt | undefined,
  candidate: PocAttempt
): 'new' | 'idempotent' | 'conflict' {
  if (!existing) return 'new';
  if (
    existing.runId === candidate.runId &&
    existing.itemId === candidate.itemId &&
    existing.ordinal === candidate.ordinal &&
    existing.stepIndex === candidate.stepIndex &&
    existing.selectedOptionId === candidate.selectedOptionId &&
    existing.correct === candidate.correct
  ) {
    return 'idempotent';
  }
  return 'conflict';
}

export function advanceRunAfterAttempt(run: PocRun, correct: boolean, nowIso: string): PocRun {
  const nextOrdinal = run.nextAttemptOrdinal + 1;
  if (!correct) {
    return {
      ...run,
      nextAttemptOrdinal: nextOrdinal,
      updatedAt: nowIso,
    };
  }
  const nextStep = Math.min(run.totalSteps, run.stepIndex + 1);
  return {
    ...run,
    stepIndex: nextStep,
    nextAttemptOrdinal: nextOrdinal,
    status: nextStep >= run.totalSteps ? 'completed' : 'active',
    updatedAt: nowIso,
  };
}
