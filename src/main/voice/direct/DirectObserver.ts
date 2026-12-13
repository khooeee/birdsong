import type { AgentPermissionRequest } from "../../../shared/agentPermissionRequest";
import type { AgentQuestion } from "../../../shared/agentQuestion";
import type { TranscriptTurn } from "../../../shared/transcript";
import type { SessionManager } from "../../sessions/SessionManager";
import type { SessionObserver } from "../../sessions/SessionObserver";
import type { DirectVoiceCall } from "./DirectVoiceCall";

/**
 * Routes the voiced session's events into direct voice: finished turns and notices are spoken,
 * questions and approvals become spoken prompts. Other sessions are ignored so their sounds still play.
 */
export class DirectObserver implements SessionObserver {
  constructor(
    private readonly sessions: SessionManager,
    /** The session voice is on, or null while it is off. */
    private readonly voicedId: () => string | null,
    private readonly currentCall: () => DirectVoiceCall | null,
  ) {}

  promptComplete(sessionId: string, result: TranscriptTurn | string): boolean {
    return this.callFor(sessionId)?.turnFinished(result) ?? false;
  }

  questionAsked(sessionId: string, question: AgentQuestion): void {
    this.callFor(sessionId)?.questionAsked(question);
  }

  permissionRequested(sessionId: string, request: AgentPermissionRequest): void {
    this.callFor(sessionId)?.permissionRequested(request);
  }

  sessionError(sessionId: string, error: string): void {
    this.callFor(sessionId)?.sessionError(error);
  }

  private callFor(sessionId: string): DirectVoiceCall | null {
    return sessionId === this.voicedId() && this.sessions.getSession(sessionId) ? this.currentCall() : null;
  }
}
