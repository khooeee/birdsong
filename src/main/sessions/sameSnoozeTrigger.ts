import type { SessionSnooze } from "../../shared/sessionSnooze";

/** Whether two snoozes wait for the same thing. */
export function sameSnoozeTrigger(a: SessionSnooze, b: SessionSnooze): boolean {
  if (a.kind === "pullRequest" && b.kind === "pullRequest") return a.url === b.url && a.condition === b.condition;
  if (a.kind === "issue" && b.kind === "issue") return a.url === b.url;
  if (a.kind === "session" && b.kind === "session") return a.sessionId === b.sessionId;
  if (a.kind === "manual" && b.kind === "manual") return a.group === b.group;
  return a.kind === "time" && b.kind === "time" && a.until === b.until;
}
