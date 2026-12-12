import type { SessionState } from "./SessionState";

/** Replies to agent questions and workflow approval cards, from the Mac, a phone or voice. */
export class SessionQuestions {
  constructor(
    private readonly state: SessionState,
    private readonly answerApproval: (sessionId: string, requestId: string, reply: unknown) => boolean | undefined,
  ) {}

  /** False when the request is gone or the reply does not fit it. */
  answer(sessionId: string, requestId: string, reply: unknown): boolean {
    return this.answerApproval(sessionId, requestId, reply) ??
      this.state.agents.get(sessionId)?.answerQuestion(requestId, reply) ?? false;
  }
}
