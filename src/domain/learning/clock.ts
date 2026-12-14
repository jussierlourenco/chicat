const DAY_FORMAT_RE = /^(\d{4})-(\d{2})-(\d{2})$/;

export interface ClockProvider {
  nowIso(): string;
  timezone: string;
}

export function createSystemClock(timezone = 'America/Sao_Paulo'): ClockProvider {
  return {
    nowIso: () => new Date().toISOString(),
    timezone,
  };
}

export function createFixedClock(fixedIso: string, timezone = 'America/Sao_Paulo'): ClockProvider {
  return {
    nowIso: () => fixedIso,
    timezone,
  };
}

/**
 * Convert an instant (ISO string or Date) into calendar YYYY-MM-DD in an IANA timezone.
 * Never adds 24h UTC; uses the profile's wall-clock calendar date.
 */
export function toLocalCalendarDay(instant: string | Date, timezone: string): string {
  const date = typeof instant === 'string' ? new Date(instant) : instant;
  if (Number.isNaN(date.getTime())) {
    throw new Error(`Instante inválido: ${String(instant)}`);
  }
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: timezone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(date);

  const y = parts.find((p) => p.type === 'year')?.value;
  const m = parts.find((p) => p.type === 'month')?.value;
  const d = parts.find((p) => p.type === 'day')?.value;
  if (!y || !m || !d) {
    throw new Error(`Falha ao formatar data no fuso ${timezone}`);
  }
  return `${y}-${m}-${d}`;
}

export function parseCalendarDay(day: string): { year: number; month: number; day: number } {
  const match = DAY_FORMAT_RE.exec(day);
  if (!match) {
    throw new Error(`Dia calendário inválido: ${day}`);
  }
  return {
    year: Number(match[1]),
    month: Number(match[2]),
    day: Number(match[3]),
  };
}

/**
 * Pure calendar day arithmetic on YYYY-MM-DD using UTC noon to remain immune to DST transitions.
 */
export function addCalendarDays(day: string, deltaDays: number): string {
  const parsed = parseCalendarDay(day);
  const dt = new Date(Date.UTC(parsed.year, parsed.month - 1, parsed.day + deltaDays, 12, 0, 0));
  const y = String(dt.getUTCFullYear()).padStart(4, '0');
  const m = String(dt.getUTCMonth() + 1).padStart(2, '0');
  const d = String(dt.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function compareCalendarDays(a: string, b: string): number {
  if (a === b) return 0;
  return a < b ? -1 : 1;
}
