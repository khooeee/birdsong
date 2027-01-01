import type { Session } from "../../shared/session";

/** The open session with this id. Otherwise throws "Session not found", which the control API answers with a 404. */
export function requireSession(sessions: { getSession: (id: string) => Session | undefined }, sessionId: string): Session {
  const session = sessions.getSession(sessionId);
  if (!session) throw new Error("Session not found");
  return session;
}
