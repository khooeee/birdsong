import type { SessionState } from "./SessionState";

/** Answers to tool calls waiting for the user's approval, from the Mac or a phone. */
export class SessionPermissions {
  constructor(private readonly state: SessionState) {}

  /** Send the user's choice to the agent waiting on it. False when that request is no longer waiting. */
  answer(sessionId: string, requestId: string, optionId: string): boolean {
    return this.state.agents.get(sessionId)?.answerPermission(requestId, optionId) ?? false;
  }
}
