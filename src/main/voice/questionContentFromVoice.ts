import type { AgentQuestionField } from "../../shared/agentQuestionField";
import type { AgentQuestionReply } from "../../shared/agentQuestionReply";
import { isRecord } from "../../shared/isRecord";

type Content = Extract<AgentQuestionReply, { action: "accept" }>["content"];

/** Option values the model chose, matched by id or by label. */
function picks(field: AgentQuestionField, given: unknown): string[] {
  const list = Array.isArray(given) ? given : typeof given === "string" ? [given] : [];
  const ids = list
    .filter((pick): pick is string => typeof pick === "string")
    .map((pick) => field.options?.find((option) =>
      option.value === pick || option.label.toLowerCase() === pick.toLowerCase().trim())?.value)
    .filter((id): id is string => !!id);
  return field.multiple ? [...new Set(ids)] : ids.slice(0, 1);
}

/** Add one spoken answer to the reply's content: options picked, or the user's own words. */
function addAnswer(content: Content, field: AgentQuestionField, answer: Record<string, unknown>): void {
  const text = typeof answer.text === "string" && answer.text.trim() ? answer.text.trim() : undefined;
  if (field.kind === "choice") {
    const chosen = picks(field, answer.option_ids);
    if (chosen.length) content[field.key] = field.multiple ? chosen : chosen[0]!;
    if (text && field.otherKey) {
      content[field.otherKey] = text;
      if (field.otherValue && !field.multiple && !chosen.length) content[field.key] = field.otherValue;
    }
  } else if (field.kind === "boolean") {
    const value = String(answer.value ?? text ?? "").toLowerCase();
    if (value === "true" || value === "false") content[field.key] = value === "true";
  } else if (field.kind === "text") {
    if (text) content[field.key] = text;
  } else {
    const value = Number(answer.value ?? text);
    if (Number.isFinite(value)) content[field.key] = value;
  }
}

/** The `answer_question` arguments as reply content; a lone question may be answered without its id. */
export function questionContentFromVoice(fields: AgentQuestionField[], args: Record<string, unknown>): Content {
  const given = (Array.isArray(args.answers) ? args.answers : []).filter(isRecord);
  const content: Content = {};
  for (const field of fields) {
    const answer = given.find((entry) => entry.question_id === field.key) ?? (fields.length === 1 ? given[0] : undefined);
    if (answer) addAnswer(content, field, answer);
  }
  return content;
}
