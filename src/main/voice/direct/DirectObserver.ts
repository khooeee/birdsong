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
    private readonly call: DirectVoiceCall,
  ) {}

  promptComplete(sessionId: string, result: TranscriptTurn | string): boolean {
    if (!this.isVoiced(sessionId)) return false;
    return this.call.turnFinished(result);
  }

  questionAsked(sessionId: string, question: AgentQuestion): void {
    if (this.isVoiced(sessionId)) this.call.questionAsked(question);
  }

  permissionRequested(sessionId: string, request: AgentPermissionRequest): void {
    if (this.isVoiced(sessionId)) this.call.permissionRequested(request);
  }

  sessionError(sessionId: string, error: string): void {
    if (this.isVoiced(sessionId)) this.call.sessionError(error);
  }

  private isVoiced(sessionId: string): boolean {
    return sessionId === this.voicedId() && !!this.sessions.getSession(sessionId);
  }
}
