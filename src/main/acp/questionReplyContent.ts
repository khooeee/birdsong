import type { AgentQuestion } from "../../shared/agentQuestion";
import type { AgentQuestionField } from "../../shared/agentQuestionField";
import type { AgentQuestionReply } from "../../shared/agentQuestionReply";
import { isRecord } from "../../shared/isRecord";
import { nonBlankText } from "../../shared/nonBlankText";

type Content = Extract<AgentQuestionReply, { action: "accept" }>["content"];
type Value = Content[string];

function typed(text: unknown): string | null {
  return nonBlankText(text)?.trim() ?? null;
}

/** A field's answer, kept only when it fits the field: a picked option, typed text, a number or a yes/no. */
function fieldValue(field: AgentQuestionField, value: unknown): Value | null {
  const allowed = new Set([...(field.options ?? []).map((option) => option.value), field.otherValue]);
  switch (field.kind) {
    case "choice": {
      const picks = (Array.isArray(value) ? value : [value]).filter(
        (pick): pick is string => typeof pick === "string" && allowed.has(pick),
      );
      if (field.multiple) return picks.length ? [...new Set(picks)] : null;
      return picks[0] ?? null;
    }
    case "text":
      return typed(value);
    case "number":
    case "integer":
      return typeof value === "number" && Number.isFinite(value) && (field.kind === "number" || Number.isInteger(value))
        ? value
        : null;
    case "boolean":
      return typeof value === "boolean" ? value : null;
  }
}

/** The answers the renderer or a phone sent, reduced to the question's own fields and well-typed values. */
export function questionReplyContent(question: AgentQuestion, content: unknown): Content {
  const given = isRecord(content) ? content : {};
  const kept: Content = {};
  for (const field of question.fields) {
    const value = fieldValue(field, given[field.key]);
    if (value !== null) kept[field.key] = value;
    const other = field.otherKey ? typed(given[field.otherKey]) : null;
    if (field.otherKey && other) kept[field.otherKey] = other;
  }
  return kept;
}
