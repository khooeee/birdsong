import type { AgentQuestionField } from "../../../shared/agentQuestionField";
import type { AgentQuestionReply } from "../../../shared/agentQuestionReply";
import { nonBlankText } from "../../../shared/nonBlankText";
import type { QuestionDraft } from "./QuestionDraft";

type Content = Extract<AgentQuestionReply, { action: "accept" }>["content"];

function typed(value: QuestionDraft[string]): string | undefined {
  return nonBlankText(value)?.trim();
}

/** The card's answers as the reply the agent receives; blank fields are left out. */
export function contentFromDraft(fields: AgentQuestionField[], draft: QuestionDraft): Content {
  const content: Content = {};
  for (const field of fields) {
    const value = draft[field.key];
    if (field.kind === "choice") {
      const other = field.otherKey ? typed(draft[field.otherKey]) : undefined;
      if (field.otherKey && other) content[field.otherKey] = other;
      if (Array.isArray(value) && value.length) content[field.key] = value;
      else if (typeof value === "string") content[field.key] = value;
      else if (other && field.otherValue && !field.multiple) content[field.key] = field.otherValue;
    } else if (field.kind === "boolean") {
      if (value === "true" || value === "false") content[field.key] = value === "true";
    } else if (field.kind === "text") {
      const text = typed(value);
      if (text) content[field.key] = text;
    } else {
      const number = Number(typed(value) ?? NaN);
      if (Number.isFinite(number) && (field.kind === "number" || Number.isInteger(number))) content[field.key] = number;
    }
  }
  return content;
}
