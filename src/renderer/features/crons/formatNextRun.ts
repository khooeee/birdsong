/** "Today 9:00 AM", "Tue 9:00 AM" within a week, or with the date when the weekday alone would be unclear. */
export function formatNextRun(at: Date, now: Date): string {
  const time: Intl.DateTimeFormatOptions = { hour: "numeric", minute: "2-digit" };
  if (at.toDateString() === now.toDateString()) return `Today ${at.toLocaleTimeString(undefined, time)}`;
  const weekAway = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 7);
  if (at < weekAway) return at.toLocaleString(undefined, { weekday: "short", ...time });
  const year = at.getFullYear() === now.getFullYear() ? undefined : "numeric";
  return at.toLocaleString(undefined, { weekday: "short", month: "short", day: "numeric", year, ...time });
}
