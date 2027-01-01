import { randomUUID } from "node:crypto";
import type { AgentQuestion } from "../../shared/agentQuestion";
import { isRecord } from "../../shared/isRecord";
import { nonBlankText } from "../../shared/nonBlankText";

/** Grok's `cursor/ask_question` as a question, with its question and option ids as field keys and values; null when it asks nothing. */
export function questionFromCursor(params: unknown): AgentQuestion | null {
  const record = isRecord(params) ? params : {};
  const asked = (Array.isArray(record.questions) ? record.questions : []).filter(isRecord);
  const title = nonBlankText(record.title);
  const single = asked.length === 1 && !title;
  const fields = asked.map((question) => ({
    key: String(question.id ?? ""),
    kind: "choice" as const,
    ...(single ? {} : { description: String(question.prompt ?? "") }),
    options: (Array.isArray(question.options) ? question.options : []).filter(isRecord).map((option) => ({
      value: String(option.id ?? ""),
      label: String(option.label ?? option.id ?? ""),
    })),
    ...(question.allowMultiple === true ? { multiple: true } : {}),
    required: true,
  })).filter((field) => field.options.length);
  if (!fields.length) return null;
  const message = title ?? (single ? String(asked[0]!.prompt ?? "") : "Please answer the following questions.");
  return { requestId: randomUUID(), message, fields };
}
