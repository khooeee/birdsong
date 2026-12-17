import { cronDayMatches } from "./cronDayMatches";
import type { CronSchedule } from "./cronSchedule";

/** True when `at` (local time) falls in a minute the schedule fires. */
export function cronMatches(schedule: CronSchedule, at: Date): boolean {
  return schedule.minutes.has(at.getMinutes()) && schedule.hours.has(at.getHours()) && cronDayMatches(schedule, at);
}
