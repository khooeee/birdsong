const DAYS_SHOWN = 6 * 7;

/** The days a calendar page shows for a month: six full weeks, including the neighboring months' days. */
export function calendarDays(month: Date, firstWeekday: number): Date[] {
  const lead = (month.getDay() - firstWeekday + 7) % 7;
  return Array.from({ length: DAYS_SHOWN }, (_, index) =>
    new Date(month.getFullYear(), month.getMonth(), 1 - lead + index));
}
