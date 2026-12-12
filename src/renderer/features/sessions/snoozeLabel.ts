import { formatSnoozeTime } from "../../../shared/formatSnoozeTime";
import { pullRequestSnoozeLabel } from "../../../shared/pullRequestSnoozeLabel";
import type { SessionSnooze } from "../../../shared/sessionSnooze";

/**
 * What a snooze waits for: "Snoozed until 3:00 PM", with the date when not today, "Waiting for checks on …",
 * "Waiting for … to merge or close", or "Waiting for … to finish".
 */
export function snoozeLabel(snooze: SessionSnooze, now = new Date()): string {
  if (snooze.kind === "manual") return `Snoozed in ${snooze.group}`;
  if (snooze.kind === "session") return `Waiting for ${snooze.title} to finish`;
  if (snooze.kind === "pullRequest") return snooze.label ?? pullRequestSnoozeLabel(snooze);
  return `Snoozed until ${formatSnoozeTime(snooze.until, now)}`;
}
