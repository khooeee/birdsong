import { githubPullRequest } from "../../../shared/githubPullRequest";
import type { SessionSnooze } from "../../../shared/sessionSnooze";

/** What one snooze waits for: "Snoozed until 3:00 PM", with the date when not today, or "Waiting for checks on …". */
export function snoozeLabel({ until, pullRequest }: SessionSnooze, now = new Date()): string {
  if (pullRequest) {
    const label = githubPullRequest(pullRequest.url)?.label ?? pullRequest.url;
    return `Waiting for ${pullRequest.condition === "approval" ? "approval" : "checks"} on ${label}`;
  }
  const at = new Date(until ?? 0);
  const today = at.toDateString() === now.toDateString();
  const date: Intl.DateTimeFormatOptions = today ? {} : { weekday: "short", month: "short", day: "numeric" };
  return `Snoozed until ${at.toLocaleString(undefined, { ...date, hour: "numeric", minute: "2-digit" })}`;
}
