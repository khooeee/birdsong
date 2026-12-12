import type { SessionSnooze } from "../../shared/sessionSnooze";

/** Whether two snoozes wait for the same thing. */
export function sameSnoozeTrigger(a: SessionSnooze, b: SessionSnooze): boolean {
  if (a.kind === "pullRequest" && b.kind === "pullRequest") return a.url === b.url && a.condition === b.condition;
  if (a.kind === "session" && b.kind === "session") return a.sessionId === b.sessionId;
  return a.kind === "time" && b.kind === "time" && a.until === b.until;
}
