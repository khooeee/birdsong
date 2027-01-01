import { cronDayMatches } from "./cronDayMatches";
import { cronMatches } from "./cronMatches";
import type { CronSchedule } from "./cronSchedule";
import { MINUTE_MS } from "./timeUnits";

/** Long enough for February 29 on one given weekday, even across a century without a leap day. */
const SEARCH_YEARS = 40;

/** The first minute after `after` when the scheduler would fire, or null if the date never comes, like February 30. */
export function nextCronRun(schedule: CronSchedule, after: Date): Date | null {
  const at = new Date((Math.floor(after.getTime() / MINUTE_MS) + 1) * MINUTE_MS);
  const lastYear = at.getFullYear() + SEARCH_YEARS;
  while (at.getFullYear() <= lastYear) {
    if (!cronDayMatches(schedule, at)) {
      at.setDate(at.getDate() + 1);
      at.setHours(0, 0, 0, 0);
    } else if (cronMatches(schedule, at)) {
      return at;
    } else {
      // Real minutes, not wall-clock ones, so daylight saving gaps and repeats match the scheduler.
      at.setTime(at.getTime() + MINUTE_MS);
    }
  }
  return null;
}
