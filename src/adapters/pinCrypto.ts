import type { PinParams } from '@/domain/types';

const DEFAULT_ITERATIONS = 100_000;
const PIN_MAX_ERRORS = 5;
const PIN_COOLDOWN_MS = 30_000;
const PIN_SESSION_TTL_MS = 5 * 60_000;

function toBase64(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.length; i += 1) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

function fromBase64(b64: string): Uint8Array {
  const binary = atob(b64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

export async function derivePinHash(
  pin: string,
  saltBytes?: Uint8Array,
  iterations = DEFAULT_ITERATIONS
): Promise<{ pinHash: string; pinSalt: string; pinParams: PinParams }> {
  if (!/^\d{4,8}$/.test(pin)) {
    throw new Error('PIN deve conter de 4 a 8 dígitos numéricos');
  }
  const salt = saltBytes ?? crypto.getRandomValues(new Uint8Array(16));
  const keyMaterial = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(pin),
    'PBKDF2',
    false,
    ['deriveBits']
  );
  const derived = await crypto.subtle.deriveBits(
    {
      name: 'PBKDF2',
      salt: salt as BufferSource,
      iterations,
      hash: 'SHA-256',
    },
    keyMaterial,
    256
  );
  return {
    pinHash: toBase64(new Uint8Array(derived)),
    pinSalt: toBase64(salt),
    pinParams: {
      algorithm: 'PBKDF2',
      hash: 'SHA-256',
      iterations,
    },
  };
}

export async function verifyPinHash(
  pin: string,
  expectedHash: string,
  saltB64: string,
  params: PinParams
): Promise<boolean> {
  if (!/^\d{4,8}$/.test(pin)) return false;
  const salt = fromBase64(saltB64);
  const derived = await derivePinHash(pin, salt, params.iterations);
  if (derived.pinHash.length !== expectedHash.length) return false;
  let diff = 0;
  for (let i = 0; i < derived.pinHash.length; i += 1) {
    diff |= derived.pinHash.charCodeAt(i) ^ expectedHash.charCodeAt(i);
  }
  return diff === 0;
}

export class DomesticPinGate {
  private unlockedUntilMs = 0;
  private failedAttempts = 0;
  private cooldownUntilMs = 0;

  isUnlocked(nowMs = Date.now()): boolean {
    return nowMs < this.unlockedUntilMs;
  }

  remainingCooldownSec(nowMs = Date.now()): number {
    if (nowMs >= this.cooldownUntilMs) return 0;
    return Math.ceil((this.cooldownUntilMs - nowMs) / 1000);
  }

  touchActivity(nowMs = Date.now()): void {
    if (this.isUnlocked(nowMs)) {
      this.unlockedUntilMs = nowMs + PIN_SESSION_TTL_MS;
    }
  }

  lock(): void {
    this.unlockedUntilMs = 0;
  }

  async attemptUnlock(
    pin: string,
    stored: { pinHash: string; pinSalt: string; pinParams: PinParams },
    nowMs = Date.now()
  ): Promise<{ ok: true } | { ok: false; cooldownSec: number; reason: string }> {
    const cooldown = this.remainingCooldownSec(nowMs);
    if (cooldown > 0) {
      return { ok: false, cooldownSec: cooldown, reason: `Aguarde ${cooldown}s antes de tentar novamente.` };
    }
    const valid = await verifyPinHash(pin, stored.pinHash, stored.pinSalt, stored.pinParams);
    if (valid) {
      this.failedAttempts = 0;
      this.cooldownUntilMs = 0;
      this.unlockedUntilMs = nowMs + PIN_SESSION_TTL_MS;
      return { ok: true };
    }
    this.failedAttempts += 1;
    if (this.failedAttempts >= PIN_MAX_ERRORS) {
      this.cooldownUntilMs = nowMs + PIN_COOLDOWN_MS;
      this.failedAttempts = 0;
      return {
        ok: false,
        cooldownSec: Math.ceil(PIN_COOLDOWN_MS / 1000),
        reason: '5 tentativas incorretas. Aguarde 30s.',
      };
    }
    return {
      ok: false,
      cooldownSec: 0,
      reason: `PIN incorreto (${this.failedAttempts}/${PIN_MAX_ERRORS}).`,
    };
  }
}
