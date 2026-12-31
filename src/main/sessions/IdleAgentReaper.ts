import type { ManagedSession } from "./ManagedSession";
import type { SessionState } from "./SessionState";
import { setSessionStatus } from "./setSessionStatus";

/** How long a session's agent may sit idle before its process stops. */
const IDLE_MS = 10 * 60_000;
/** The same for a session the user is done with: long enough for a finished turn to settle or a queued prompt to start. */
const RELEASED_IDLE_MS = 5_000;
/** How soon to look again at a released session whose agent was still busy, such as with a subagent. */
const RELEASED_RETRY_MS = 60_000;

/**
 * Stops a session's agent process once the session has sat idle for 10 minutes, or right after the user
 * is done with it, so idle sessions cost no CPU, memory or energy. The session keeps its agent session
 * id; the next prompt resumes it on a fresh process, as after a restart.
 */
export class IdleAgentReaper {
  private timers = new Map<string, ReturnType<typeof setTimeout>>();
  /** Sessions the user is done with, until something needs their agent again. */
  private released = new Set<string>();

  constructor(private readonly state: SessionState) {}

  /** Restart the session's idle clock. Every status change calls this. */
  touch(sessionId: string): void {
    this.wait(sessionId, this.released.has(sessionId) ? RELEASED_IDLE_MS : IDLE_MS);
  }

  /** The user is done with the session: stop its agent as soon as it has no work left. */
  release(sessionId: string): void {
    if (!this.state.agents.has(sessionId)) return;
    this.released.add(sessionId);
    this.touch(sessionId);
  }

  /** Something needs the session's agent again, such as a visit or a prompt: back to the usual idle time. */
  keep(sessionId: string): void {
    if (this.released.delete(sessionId)) this.touch(sessionId);
  }

  private wait(sessionId: string, ms: number): void {
    this.cancel(sessionId);
    if (!this.state.agents.has(sessionId)) return;
    this.timers.set(sessionId, setTimeout(() => this.stopIfIdle(sessionId), ms));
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
    if (!acp) {
      this.released.delete(sessionId);
      return;
    }
    if (!session || !isIdle(session) || state.switchingAgents.has(sessionId) || !acp.canStopWhenIdle) {
      // Still working, or waiting on the user: look again later.
      this.wait(sessionId, this.released.has(sessionId) ? RELEASED_RETRY_MS : IDLE_MS);
      return;
    }
    this.released.delete(sessionId);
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
