import type { SessionListPayload } from "../../shared/birdsongEvents";
import type { Session } from "../../shared/session";
import type { SessionManager } from "../sessions/SessionManager";

type Handlers = {
  /** The session was closed. */
  onClosed: () => void;
  /** It was renamed, so the voice indicator needs its new title. */
  onRenamed: (session: Session) => void;
  /** The Mac shows another session. */
  onOtherOpened: (sessionId: string) => void;
};

/**
 * Binds voice to its session, and reports when it closes, is renamed or is no longer the one on screen (from the rail
 * updates SessionManager sends).
 */
export class VoiceSessionBinding {
  private sessionId: string | null = null;
  private title = "";

  constructor(private readonly sessions: SessionManager, private readonly handlers: Handlers) {
    sessions.subscribe((channel, payload) => {
      if (channel === "sessions:changed") this.check(payload);
    });
  }

  /** The open session by id, or throws for one that was closed meanwhile. */
  require(sessionId: string): Session {
    const session = this.sessions.getSession(sessionId);
    if (!session) throw new Error("That session is closed.");
    return session;
  }

  set(sessionId: string): void {
    const session = this.require(sessionId);
    this.sessionId = sessionId;
    this.title = session.title;
  }

  clear(): void {
    this.sessionId = null;
    this.title = "";
  }

  private check({ activeTabId }: SessionListPayload): void {
    if (!this.sessionId) return;
    const session = this.sessions.getSession(this.sessionId);
    if (!session) return this.handlers.onClosed();
    if (session.title !== this.title) {
      this.title = session.title;
      this.handlers.onRenamed(session);
    }
    if (activeTabId && activeTabId !== this.sessionId && this.sessions.getSession(activeTabId)) {
      this.handlers.onOtherOpened(activeTabId);
    }
  }
}
