const pullRequestEnd = {
  passed: ["✅", "checks passed on"],
  failed: ["❌", "checks failed on"],
  empty: ["⏰", "no checks appeared on"],
  approved: ["✅", "PR approved"],
  closed: ["⏰", "PR closed"],
  merged: ["⏰", "PR merged"],
} as const;

type SnoozeEnd =
  | { kind: "time"; until: number }
  | { kind: "pullRequest"; label: string; result: keyof typeof pullRequestEnd };

/** The time the snooze was set for; the day too when it was not today, since a sleeping Mac re-pins late. */
function snoozeTimeLabel(until: number, now: Date): string {
  const at = new Date(until);
  const sameDay = at.toDateString() === now.toDateString();
  return at.toLocaleString(undefined, { weekday: sameDay ? undefined : "short", hour: "numeric", minute: "2-digit" });
}

/**
 * The line a session gets when one of its snoozes ends, saying why. `stillSnoozed` counts the snoozes left; with
 * none left the session is back from snooze.
 */
export function snoozeEndedNotice(end: SnoozeEnd, stillSnoozed = 0, now = new Date()): string {
  const [icon, reason] = end.kind === "time"
    ? ["⏰", snoozeTimeLabel(end.until, now)]
    : [pullRequestEnd[end.result][0], `${pullRequestEnd[end.result][1]} ${end.label}`];
  return stillSnoozed
    ? `${icon} Snooze ended: ${reason} · ${stillSnoozed} still snoozed`
    : `${icon} Back from snooze: ${reason}`;
}
