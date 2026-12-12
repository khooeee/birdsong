import type { SessionSnooze } from "../../shared/sessionSnooze";

type Trigger = Pick<SessionSnooze, "until" | "pullRequest" | "afterSession">;

/** Whether two snoozes wait for the same thing. */
export function sameSnoozeTrigger(a: Trigger, b: Trigger): boolean {
  if (a.pullRequest && b.pullRequest) {
    return a.pullRequest.url === b.pullRequest.url && a.pullRequest.condition === b.pullRequest.condition;
  }
  if (a.afterSession && b.afterSession) return a.afterSession.sessionId === b.afterSession.sessionId;
  return a.until !== undefined && a.until === b.until;
}
