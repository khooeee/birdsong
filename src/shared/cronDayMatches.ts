import type { CronSchedule } from "./cronSchedule";

/** True when the schedule fires at some time on `at`'s local date. */
export function cronDayMatches(schedule: CronSchedule, at: Date): boolean {
  if (!schedule.months.has(at.getMonth() + 1)) return false;
  const dayOfMonth = schedule.daysOfMonth.has(at.getDate());
  const dayOfWeek = schedule.daysOfWeek.has(at.getDay());
  if (schedule.dayOfMonthStar || schedule.dayOfWeekStar) return dayOfMonth && dayOfWeek;
  return dayOfMonth || dayOfWeek;
}
