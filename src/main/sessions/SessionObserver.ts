import type { AgentPermissionRequest } from "../../shared/agentPermissionRequest";
import type { CursorAskQuestionRequest } from "../../shared/agentRequests";

/** Main-process listener for session events (the voice agent announces them). */
export interface SessionObserver {
  /**
   * A prompt finished, or Birdsong added a `notice` such as a snooze ending.
   * Return true when it will be announced so the renderer skips its sound.
   */
  promptComplete(sessionId: string, notice?: string): boolean;
  askQuestion(request: CursorAskQuestionRequest): void;
  questionSettled(requestId: string): void;
  /** A tool call became the oldest one the session waits on for approval. */
  permissionRequested(sessionId: string, request: AgentPermissionRequest): void;
  /** The session newly entered the error state. */
  sessionError(sessionId: string, error: string): void;
}
