const UNIT_MS: Record<string, number> = { d: 86_400_000, h: 3_600_000, m: 60_000, s: 1_000 };

/** Devin's countdown gives an approximate reset instant relative to the reading. */
export function parseDevinReset(text: string, now: number): number | null {
  const countdown = /^resets? in\s+((?:\d+\s*[dhms]\s*)+)$/i.exec(text.trim())?.[1];
  if (!countdown) return null;
  let duration = 0;
  for (const [, count, unit] of countdown.toLowerCase().matchAll(/(\d+)\s*([dhms])/g)) {
    duration += Number(count) * UNIT_MS[unit];
  }
  const reset = now + duration;
  return Number.isFinite(reset) ? reset : null;
}
