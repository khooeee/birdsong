import type { SessionManager } from "../sessions/SessionManager";

/**
 * Puts speech and errors into the voiced session's chat, in order. A reply joins the turn the user's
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

  /** The next reply starts its own turn. */
  close(): void {
    this.writes = this.writes.then(() => {
      this.openTurnId = null;
    });
  }

  /** Finish recording the last exchange before an immediate restart or a device handoff. */
  async transcript(sessionId: string) {
    await this.writes;
    return this.sessions.getTranscript(sessionId);
  }

  write(kind: "heard" | "said" | "error", text: string): void {
    const sessionId = this.sessionId();
    if (!sessionId) return;
    this.writes = this.writes
      .then(async () => {
        this.openTurnId = await this.sessions.noteVoice(sessionId, kind, text, kind === "said" ? this.openTurnId : null);
      })
      .catch((error) => console.error("Could not add voice to the chat", error));
  }
}
