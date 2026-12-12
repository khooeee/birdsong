import type { AgentQuestion } from "../../shared/agentQuestion";
import type { AgentQuestionReply } from "../../shared/agentQuestionReply";
import { clipText } from "../../shared/clipText";

/** The transcript line for how the user settled a question. */
export function questionReplyNote(question: AgentQuestion, reply: AgentQuestionReply | null): string {
  if (!reply) return "Question cancelled";
  if (reply.action === "decline") return "Skipped the agent's question";
  const answers = question.fields.flatMap((field) => {
    const value = reply.content[field.key];
    const picks = (Array.isArray(value) ? value : value === undefined ? [] : [value])
      .filter((pick) => pick !== field.otherValue)
      .map((pick) => field.options?.find((option) => option.value === pick)?.label ?? String(pick));
    const other = field.otherKey ? reply.content[field.otherKey] : undefined;
    const all = other === undefined ? picks : [...picks, String(other)];
    return all.length ? [all.join(", ")] : [];
  });
  return answers.length ? `Answered: ${clipText(answers.join("; "), 200)}` : "Answered the agent's question";
}
