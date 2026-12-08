import type { Session } from "../../../shared/session";

/** Sessions another one can wait for, in rail order with running ones first; never the snoozed session itself. */
export function snoozeTargetSessions(sessions: Session[], sessionId: string): { session: Session; busy: boolean }[] {
  const targets = sessions
    .filter((session) => session.id !== sessionId)
    .map((session) => ({ session, busy: session.status === "running" || session.status === "connecting" }));
  return [...targets.filter(({ busy }) => busy), ...targets.filter(({ busy }) => !busy)];
}
