import type { AgentPermissionRequest } from "../../shared/agentPermissionRequest";
import type { AgentQuestion } from "../../shared/agentQuestion";
import type { TranscriptTurn } from "../../shared/transcript";

/** Main-process listener for session events (the voice agent announces them). */
export interface SessionObserver {
  /**
   * The finished turn (newer prompts may already be queued), or a notice such as a snooze ending.
   * Return true when it will be announced so the renderer skips its sound.
   */
  promptComplete(sessionId: string, result: TranscriptTurn | string): boolean;
  /** A question became the oldest one the session waits on for the user. */
  questionAsked(sessionId: string, question: AgentQuestion): void;
  /** A tool call became the oldest one the session waits on for approval. */
  permissionRequested(sessionId: string, request: AgentPermissionRequest): void;
  /** The session newly entered the error state. */
  sessionError(sessionId: string, error: string): void;
}
