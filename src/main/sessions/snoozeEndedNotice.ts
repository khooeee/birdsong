const pullRequestNotice = {
  passed: "✅ Back from snooze: checks passed on",
  failed: "❌ Back from snooze: checks failed on",
  empty: "⏰ Back from snooze: no checks appeared on",
  approved: "✅ Back from snooze: PR approved",
  closed: "⏰ Back from snooze: PR closed",
  merged: "⏰ Back from snooze: PR merged",
};

type SnoozeEnd =
  | { kind: "time"; until: number }
  | { kind: "pullRequest"; label: string; result: keyof typeof pullRequestNotice };

/** The time the snooze was set for; the day too when it was not today, since a sleeping Mac re-pins late. */
function snoozeTimeLabel(until: number, now: Date): string {
  const at = new Date(until);
  const sameDay = at.toDateString() === now.toDateString();
  return at.toLocaleString(undefined, { weekday: sameDay ? undefined : "short", hour: "numeric", minute: "2-digit" });
}

/** The line a session gets when it comes back from a snooze, saying why. */
export function snoozeEndedNotice(end: SnoozeEnd, now = new Date()): string {
  switch (end.kind) {
    case "pullRequest":
      return `${pullRequestNotice[end.result]} ${end.label}`;
    case "time":
      return `⏰ Back from snooze: ${snoozeTimeLabel(end.until, now)}`;
  }
}
