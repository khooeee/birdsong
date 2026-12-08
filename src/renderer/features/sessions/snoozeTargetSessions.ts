import type { Session } from "../../../shared/session";

/** Sessions another one can wait for: the running ones in rail order, never the snoozed session itself. */
export function snoozeTargetSessions(sessions: Session[], sessionId: string): Session[] {
  return sessions.filter((session) =>
    session.id !== sessionId && (session.status === "running" || session.status === "connecting"));
}
