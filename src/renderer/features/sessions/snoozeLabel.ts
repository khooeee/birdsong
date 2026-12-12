import { githubPullRequest } from "../../../shared/githubPullRequest";
import type { SessionSnooze } from "../../../shared/sessionSnooze";

/**
 * What a snooze waits for: "Snoozed until 3:00 PM", with the date when not today, "Waiting for checks on …",
 * "Waiting for … to merge or close", or "Waiting for … to finish".
 */
export function snoozeLabel(snooze: SessionSnooze, now = new Date()): string {
  if (snooze.kind === "manual") return `Snoozed in ${snooze.group}`;
  if (snooze.kind === "session") return `Waiting for ${snooze.title} to finish`;
  if (snooze.kind === "pullRequest") {
    const label = githubPullRequest(snooze.url)?.label ?? snooze.url;
    if (snooze.condition === "merge") return `Waiting for ${label} to merge or close`;
    if (snooze.condition === "commitStatus") return `Waiting for commit status on ${label}`;
    return `Waiting for ${snooze.condition === "approval" ? "approval" : "checks"} on ${label}`;
  }
  const at = new Date(snooze.until);
  const today = at.toDateString() === now.toDateString();
  const date: Intl.DateTimeFormatOptions = today ? {} : { weekday: "short", month: "short", day: "numeric" };
  return `Snoozed until ${at.toLocaleString(undefined, { ...date, hour: "numeric", minute: "2-digit" })}`;
}
