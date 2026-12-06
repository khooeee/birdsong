/** Why a snoozed session came back. More kinds, such as a pull request's checks finishing, join this union. */
type SnoozeEnd = { kind: "time"; until: number };

/** The time the snooze was set for; the day too when it was not today, since a sleeping Mac re-pins late. */
function snoozeTimeLabel(until: number, now: Date): string {
  const at = new Date(until);
  const sameDay = at.toDateString() === now.toDateString();
  return at.toLocaleString(undefined, { weekday: sameDay ? undefined : "short", hour: "numeric", minute: "2-digit" });
}

/** The line a session gets when it comes back from a snooze, saying why. */
export function snoozeEndedNotice(end: SnoozeEnd, now = new Date()): string {
  switch (end.kind) {
    case "time":
      return `⏰ Back from snooze: ${snoozeTimeLabel(end.until, now)}`;
  }
}
