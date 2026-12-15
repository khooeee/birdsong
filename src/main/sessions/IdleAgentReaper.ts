import type { ManagedSession } from "./ManagedSession";
import type { SessionState } from "./SessionState";
import { setSessionStatus } from "./setSessionStatus";

/** How long a session's agent may sit idle before its process stops. */
const IDLE_MS = 10 * 60_000;

/**
 * Stops a session's agent process once the session has sat idle for 10 minutes, so idle sessions
 * cost no CPU or energy. The session keeps its agent session id; the next prompt resumes it on a
 * fresh process, as after a restart.
 */
export class IdleAgentReaper {
  private timers = new Map<string, ReturnType<typeof setTimeout>>();

  constructor(private readonly state: SessionState) {}

  /** Restart the session's idle clock. Every status change calls this. */
  touch(sessionId: string): void {
    this.cancel(sessionId);
    if (!this.state.agents.has(sessionId)) return;
    this.timers.set(sessionId, setTimeout(() => this.stopIfIdle(sessionId), IDLE_MS));
  }

  private cancel(sessionId: string): void {
    const timer = this.timers.get(sessionId);
    if (timer) clearTimeout(timer);
    this.timers.delete(sessionId);
  }

  private stopIfIdle(sessionId: string): void {
    this.timers.delete(sessionId);
    const { state } = this;
    const acp = state.agents.get(sessionId);
    const session = state.sessions.get(sessionId);
    if (!acp) return;
    if (!session || !isIdle(session) || state.switchingAgents.has(sessionId) || !acp.canStopWhenIdle) {
      // Still working, or waiting on the user: look again later.
      this.touch(sessionId);
      return;
    }
    state.agents.delete(sessionId);
    void acp.dispose().catch(() => undefined);
    // Like a session restored at launch: no agent until the next prompt or visit.
    if (session.status === "ready") setSessionStatus(state, sessionId, "idle", null);
  }
}

/** No turn running, and no question or permission request waiting for the user. */
function isIdle(session: ManagedSession): boolean {
  if (session.status === "running" || session.status === "connecting") return false;
  return !session.question && !session.permissionRequest;
}
