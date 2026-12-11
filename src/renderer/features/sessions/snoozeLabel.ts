import { githubPullRequest } from "../../../shared/githubPullRequest";
import type { SessionSnooze } from "../../../shared/sessionSnooze";

/**
 * What one snooze waits for: "Snoozed until 3:00 PM", with the date when not today, "Waiting for checks on …",
 * "Waiting for … to merge or close", or "Waiting for … to finish".
 */
export function snoozeLabel({ until, pullRequest, afterSession }: SessionSnooze, now = new Date()): string {
  if (afterSession) return `Waiting for ${afterSession.title} to finish`;
  if (pullRequest) {
    const label = githubPullRequest(pullRequest.url)?.label ?? pullRequest.url;
    if (pullRequest.condition === "merge") return `Waiting for ${label} to merge or close`;
    if (pullRequest.condition === "commitStatus") return `Waiting for commit status on ${label}`;
    return `Waiting for ${pullRequest.condition === "approval" ? "approval" : "checks"} on ${label}`;
  }
  const at = new Date(until ?? 0);
  const today = at.toDateString() === now.toDateString();
  const date: Intl.DateTimeFormatOptions = today ? {} : { weekday: "short", month: "short", day: "numeric" };
  return `Snoozed until ${at.toLocaleString(undefined, { ...date, hour: "numeric", minute: "2-digit" })}`;
}
