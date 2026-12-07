const MINUTE_MS = 60_000;
const DAY_MS = 24 * 60 * MINUTE_MS;
const WEEKDAYS = ["sun", "mon", "tue", "wed", "thu", "fri", "sat"];

/**
 * Claude reports a quota reset as clock time in its error text: "You've hit your weekly limit ·
 * resets 5pm (America/Los_Angeles) · out of usage credits", or with a weekday and no zone:
 * "You've hit your weekly limit · resets Mon 12:00am". A reset without a zone is local time.
 */
export function claudeLimitResetAt(message: string, now: number): number | null {
  const limit = /^(?:Internal error:\s*)?You've hit your .+? limit\s*·\s*resets (.+?)(?:\s*·.*)?$/iu.exec(message.trim());
  if (!limit) return null;
  const match = /^(?:([a-z]{3})[a-z]*\s+)?(\d{1,2})(?::(\d{2}))?\s*(am|pm)\s*(?:\(([^)]+)\))?$/i.exec(limit[1].trim());
  if (!match) return null;
  const [, weekdayName, hourText, minuteText = "0", meridiem, timeZone] = match;
  const hour = Number(hourText);
  const minute = Number(minuteText);
  const weekday = weekdayName ? WEEKDAYS.indexOf(weekdayName.toLowerCase()) : -1;
  if (hour < 1 || hour > 12 || minute > 59 || (weekdayName && weekday < 0)) return null;
  try {
    const zone = timeZone ?? Intl.DateTimeFormat().resolvedOptions().timeZone;
    const formatter = new Intl.DateTimeFormat("en-US", {
      timeZone: zone, weekday: "short", year: "numeric", month: "numeric", day: "numeric",
      hour: "numeric", minute: "numeric", hourCycle: "h23",
    });
    const partsOf = (time: number): Record<string, string> =>
      Object.fromEntries(formatter.formatToParts(time).map((part) => [part.type, part.value]));
    // Represent the displayed wall clock as UTC so offset arithmetic stays independent of the host's zone.
    const wallTime = (time: number): number => {
      const parts = partsOf(time);
      return Date.UTC(Number(parts.year), Number(parts.month) - 1, Number(parts.day), Number(parts.hour), Number(parts.minute));
    };
    const today = new Date(wallTime(now));
    today.setUTCHours(hour % 12 + (meridiem.toLowerCase() === "pm" ? 12 : 0), minute, 0, 0);
    const todayWeekday = WEEKDAYS.indexOf(partsOf(now).weekday.slice(0, 3).toLowerCase());
    // A bare time already past today means tomorrow; a weekday already past this week means next week.
    const days = weekday < 0 ? [0, 1, 2] : [(weekday - todayWeekday + 7) % 7, (weekday - todayWeekday + 7) % 7 + 7];
    for (const day of days) {
      const target = today.getTime() + day * DAY_MS;
      // Sample both sides of a DST change; verify each candidate against the requested wall clock.
      const candidates = [-DAY_MS, 0, DAY_MS].map((shift) => {
        const sample = target + shift;
        return target - (wallTime(sample) - sample);
      }).filter((time) => wallTime(time) === target && time >= now - MINUTE_MS);
      if (candidates.length) return Math.min(...candidates);
    }
  } catch {
    // An unknown time zone must not turn a quota error into a scheduling error.
  }
  return null;
}
