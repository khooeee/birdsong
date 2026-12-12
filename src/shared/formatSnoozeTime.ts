/** Show the wake time, including the date for snoozes that end on another day. */
export function formatSnoozeTime(until: number, now = new Date()): string {
  const at = new Date(until);
  const today = at.toDateString() === now.toDateString();
  const date: Intl.DateTimeFormatOptions = today ? {} : { weekday: "short", month: "short", day: "numeric" };
  return at.toLocaleString(undefined, { ...date, hour: "numeric", minute: "2-digit" });
}
