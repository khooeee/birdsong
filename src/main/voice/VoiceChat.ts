import type { SessionManager } from "../sessions/SessionManager";

type ReplySlot = { turnId: string; before: string };

/** Enough for a reply that is still streaming when the next one starts. */
const RECENT_REPLIES = 4;

/**
 * Puts speech and errors into the voiced session's chat, in order. A reply joins the turn the user's words opened
 * (or the reply before it) until a notice, a restart or another turn comes between them. A streaming reply keeps its place.
 */
export class VoiceChat {
  private openTurnId: string | null = null;
  private readonly replies = new Map<string, ReplySlot>();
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

  write(kind: "heard" | "error", text: string): void {
    this.queue(async (sessionId) => {
      this.openTurnId = await this.sessions.noteVoice(sessionId, kind, text);
    });
  }

  /** Show what reply `responseId` has said so far, in place of its earlier text. */
  say(responseId: string, text: string): void {
    this.queue(async (sessionId) => {
      const slot = responseId ? this.replies.get(responseId) : undefined;
      const next = await this.sessions.noteVoiceReply(sessionId, text, slot ?? { join: this.openTurnId });
      if (!next) return;
      // Only a new reply moves the open turn, so a close() while a reply streams still holds.
      if (!slot) this.openTurnId = next.turnId;
      if (!responseId) return;
      this.replies.set(responseId, next);
      if (this.replies.size > RECENT_REPLIES) this.replies.delete(this.replies.keys().next().value!);
    });
  }

  private queue(write: (sessionId: string) => Promise<void>): void {
    const sessionId = this.sessionId();
    if (!sessionId) return;
    this.writes = this.writes.then(() => write(sessionId)).catch((error) => console.error("Could not add voice to the chat", error));
  }
}
