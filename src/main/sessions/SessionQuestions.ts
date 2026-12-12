import type { SessionState } from "./SessionState";

/** Replies to agent questions waiting for the user, from the Mac, a phone or voice. */
export class SessionQuestions {
  constructor(private readonly state: SessionState) {}

  /** Send the user's reply to the agent waiting on it. False when that question is gone or the reply does not fit it. */
  answer(sessionId: string, requestId: string, reply: unknown): boolean {
    return this.state.agents.get(sessionId)?.answerQuestion(requestId, reply) ?? false;
  }
}
