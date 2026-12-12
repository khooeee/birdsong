import { PULL_REQUEST_TYPES } from "../../shared/pullRequestTypes";
import type { SessionSnooze } from "../../shared/sessionSnooze";
import type { SnoozeEnd } from "../sessions/snoozeEndedNotice";

/** What a wait step ended as, and its result for the next step; neither for a time. */
export function waitResult(snooze: SessionSnooze, end: SnoozeEnd): { outcome?: string; result?: string } {
  if (end.kind !== "pullRequest" || snooze.kind !== "pullRequest") return {};
  // With no checks, nothing failed.
  const outcome = end.result === "empty" ? "passed" : end.result;
  return { outcome, result: `Waited for ${PULL_REQUEST_TYPES[snooze.condition].name} on ${snooze.url}: ${outcome}.` };
}
