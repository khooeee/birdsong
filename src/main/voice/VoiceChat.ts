import type { SessionManager } from "../sessions/SessionManager";

/**
 * Puts what the user and voice say into the voiced session's chat, in order. A reply joins the turn the user's
 * words opened (or the reply before it) until a notice, a restart or another turn comes between them.
 */
export class VoiceChat {
  private openTurnId: string | null = null;
  private writes: Promise<void> = Promise.resolve();

  constructor(
    private readonly sessions: SessionManager,
    /** The session voice is on, or null while it is off. */
    private readonly sessionId: () => string | null,
  ) {}

  heard(text: string): void {
    this.write("heard", text);
  }

  said(text: string): void {
    this.write("said", text);
  }

  /** The next reply starts its own turn. */
  close(): void {
    this.writes = this.writes.then(() => {
      this.openTurnId = null;
    });
  }

  private write(kind: "heard" | "said", text: string): void {
    const sessionId = this.sessionId();
    if (!sessionId) return;
    this.writes = this.writes
      .then(async () => {
        this.openTurnId = await this.sessions.noteVoice(sessionId, kind, text, kind === "said" ? this.openTurnId : null);
      })
      .catch((error) => console.error("Could not add voice to the chat", error));
  }
}
