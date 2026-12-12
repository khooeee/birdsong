import type { AgentQuestion } from "../../shared/agentQuestion";
import type { AgentQuestionReply } from "../../shared/agentQuestionReply";
import { parseQuestionReply } from "./parseQuestionReply";
import { WaitingRequests } from "./WaitingRequests";

/** Agent questions waiting for the user, oldest first. The session shows the oldest until it is answered. */
export class PendingQuestions {
  private readonly waiting: WaitingRequests<{
    requestId: string;
    question: AgentQuestion;
    keepAfterTurn: boolean;
  }, AgentQuestionReply>;

  constructor(show: (question: AgentQuestion | null) => void) {
    this.waiting = new WaitingRequests((entry) => show(entry?.question ?? null));
  }

  /** Resolves with the user's reply, or null when the question is cancelled. */
  request(question: AgentQuestion, signal?: AbortSignal, keepAfterTurn = false): Promise<AgentQuestionReply | null> {
    return this.waiting.add({ requestId: question.requestId, question, keepAfterTurn }, signal);
  }

  /** The user's reply, checked against its question. False when the question is gone or the reply does not fit it. */
  answer(requestId: string, raw: unknown): boolean {
    const question = this.waiting.find(requestId)?.question;
    const reply = question ? parseQuestionReply(question, raw) : null;
    if (!reply) return false;
    this.waiting.settle(requestId, reply);
    return true;
  }

  /** The user sent a message instead of answering: every waiting question is skipped. */
  skipAll(): void {
    this.waiting.settleAll({ action: "decline" });
  }

  /** A normal turn end clears blocking questions. Async questions can be answered between turns. */
  cancelAtTurnEnd(): void {
    this.waiting.settleAll(null, (request) => !request.keepAfterTurn);
  }

  /** Stop, a closed session or a lost agent: every waiting question answers cancelled. */
  cancel(): void {
    this.waiting.settleAll(null);
  }
}
