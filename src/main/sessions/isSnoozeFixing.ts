import type { Session } from "../../shared/session";

/** Whether the agent is on a fix round of the session's own snooze. Those turns stay quiet; the snooze reports its wake. */
export function isSnoozeFixing({ snooze }: Session): boolean {
  return snooze?.kind === "pullRequest" && snooze.fixing === true;
}
