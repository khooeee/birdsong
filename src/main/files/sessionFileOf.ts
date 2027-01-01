import type { SessionManager } from "../sessions/SessionManager";

/** Resolve a local session for file IPC, rejecting sandbox paths on this computer. */
export function sessionFileOf(sessions: SessionManager) {
  return (sessionId: string) => {
    const session = sessions.getSession(sessionId);
    if (!session) throw new Error("This agent session no longer exists.");
    if (session.sandbox) throw new Error("Local files are unavailable for sandbox sessions.");
    return session;
  };
}
