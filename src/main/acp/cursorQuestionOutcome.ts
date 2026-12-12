import type { AgentQuestion } from "../../shared/agentQuestion";
import type { AgentQuestionReply } from "../../shared/agentQuestionReply";

/** The user's reply as `cursor/ask_question` expects it: option ids per question, skipped, or cancelled. */
export function cursorQuestionOutcome(question: AgentQuestion, reply: AgentQuestionReply | null): Record<string, unknown> {
  if (!reply) return { outcome: "cancelled" };
  if (reply.action === "decline") return { outcome: "skipped" };
  return {
    outcome: "answered",
    answers: question.fields.map((field) => {
      const value = reply.content[field.key];
      return { questionId: field.key, selectedOptionIds: Array.isArray(value) ? value : value === undefined ? [] : [String(value)] };
    }),
  };
}
