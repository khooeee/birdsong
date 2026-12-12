import type { AgentQuestion } from "../../shared/agentQuestion";
import type { AgentQuestionReply } from "../../shared/agentQuestionReply";
import { isRecord } from "../../shared/isRecord";
import { questionAnswered } from "../../shared/questionAnswered";
import { questionReplyContent } from "./questionReplyContent";

/** A reply from the renderer, a phone or voice, checked against its question; null when it skips a required answer or is malformed. */
export function parseQuestionReply(question: AgentQuestion, raw: unknown): AgentQuestionReply | null {
  if (!isRecord(raw)) return null;
  if (raw.action === "decline") return { action: "decline" };
  if (raw.action !== "accept") return null;
  const content = questionReplyContent(question, raw.content);
  return questionAnswered(question.fields, content) ? { action: "accept", content } : null;
}
