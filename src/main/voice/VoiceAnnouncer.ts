import type { AgentPermissionRequest } from "../../shared/agentPermissionRequest";
import type { AgentQuestion } from "../../shared/agentQuestion";
import { agentTurns } from "../../shared/agentTurns";
import type { SessionManager } from "../sessions/SessionManager";
import type { SessionObserver } from "../sessions/SessionObserver";
import { voiceNoticeText } from "./voiceNoticeText";
import type { VoiceNotices } from "./VoiceNotices";

/**
 * Turns the voice's own session events into voice notices: finished turns, questions, approval requests and errors.
 * Other sessions are never announced, so their finished turns play the usual completion sound.
 */
export class VoiceAnnouncer implements SessionObserver {
  constructor(
    private readonly sessions: SessionManager,
    private readonly notices: VoiceNotices,
    /** The session voice is on, or null while it is off. */
    private readonly voicedId: () => string | null,
  ) {}

  promptComplete(sessionId: string, notice?: string): boolean {
    if (this.isVoiced(sessionId) && notice) {
      this.notices.push(voiceNoticeText.sessionNotice(notice));
      return true;
    }
    if (this.isVoiced(sessionId)) {
      void this.sessions.getTranscript(sessionId).then((turns) => {
        if (!this.isVoiced(sessionId)) return;
        const turn = agentTurns(turns).at(-1);
        if (turn?.status === "complete") this.notices.push(voiceNoticeText.turnFinished(turn));
      });
      return true;
    }
    return false;
  }

  questionAsked(sessionId: string, question: AgentQuestion): void {
    if (this.isVoiced(sessionId)) this.notices.push(voiceNoticeText.question(question));
  }

  permissionRequested(sessionId: string, request: AgentPermissionRequest): void {
    if (this.isVoiced(sessionId)) this.notices.push(voiceNoticeText.permission(request));
  }

  sessionError(sessionId: string, error: string): void {
    if (this.isVoiced(sessionId)) this.notices.push(voiceNoticeText.sessionError(error));
  }

  /** Voice is on this session (even a cron one: the user chose it). */
  private isVoiced(sessionId: string): boolean {
    return sessionId === this.voicedId() && !!this.sessions.getSession(sessionId);
  }
}
