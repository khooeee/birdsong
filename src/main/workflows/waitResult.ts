import type { PullRequestSnooze } from "../../shared/pullRequestSnooze";
import type { SessionSnooze } from "../../shared/sessionSnooze";
import type { SnoozeEnd } from "../sessions/snoozeEndedNotice";

const names: Record<PullRequestSnooze["condition"], string> = {
  checks: "checks", approval: "approval", merge: "merge", commitStatus: "commit status",
};

/** What a wait step ended as, and its result for the next step; neither for a time. */
export function waitResult({ pullRequest }: SessionSnooze, end: SnoozeEnd): { outcome?: string; result?: string } {
  if (end.kind !== "pullRequest" || !pullRequest) return {};
  // With no checks, nothing failed.
  const outcome = end.result === "empty" ? "passed" : end.result;
  return { outcome, result: `Waited for ${names[pullRequest.condition]} on ${pullRequest.url}: ${outcome}.` };
}
