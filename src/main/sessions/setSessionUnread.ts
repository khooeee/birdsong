import type { SessionDeps } from "./SessionDeps";

/** Show or clear a session's unread dot, in the rail and on the phone, and save it across restarts. */
export function setSessionUnread(
  { state, persistence }: Pick<SessionDeps, "state" | "persistence">,
  sessionId: string,
  unread: boolean,
): void {
  const session = state.sessions.get(sessionId);
  if (!session || !!session.unread === unread) return;
  session.unread = unread;
  state.emitSessions();
  persistence.queuePersist();
}
