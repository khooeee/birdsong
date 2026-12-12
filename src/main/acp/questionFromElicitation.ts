import { randomUUID } from "node:crypto";
import type * as acp from "@agentclientprotocol/sdk/unstable";
import type { AgentQuestion } from "../../shared/agentQuestion";
import type { AgentQuestionField } from "../../shared/agentQuestionField";
import { isRecord } from "../../shared/isRecord";
import { questionFieldFromProperty } from "./questionFieldFromProperty";

/** Codex's own "Other" option, which it expects picked when the user types an answer in its note field. */
const CODEX_OTHER_OPTION = "None of the above";

function codexMeta(property: unknown): Record<string, unknown> {
  const meta = isRecord(property) && isRecord(property._meta) ? property._meta : {};
  return isRecord(meta.codex) ? meta.codex : {};
}

/**
 * The choice a free-text field answers in the user's own words: Claude names it `<choice>_custom`, Codex marks it
 * as the question's `user_note`.
 */
function choiceKeyForText(key: string, property: unknown, choices: Map<string, AgentQuestionField>): string | null {
  const claude = key.endsWith("_custom") ? key.slice(0, -"_custom".length) : null;
  if (claude && choices.has(claude)) return claude;
  const codex = codexMeta(property);
  return codex.role === "user_note" && typeof codex.questionId === "string" && choices.has(codex.questionId)
    ? codex.questionId
    : null;
}

/** An `elicitation/create` form as a question; null when it is not a form or has a required field Birdsong cannot show. */
export function questionFromElicitation(params: acp.CreateElicitationRequest): AgentQuestion | null {
  if (params.mode !== "form" || !("requestedSchema" in params)) return null;
  const schema = params.requestedSchema as acp.ElicitationSchema;
  const required = new Set(schema.required ?? []);
  const properties = Object.entries(schema.properties ?? {});
  const fields: AgentQuestionField[] = [];
  const choices = new Map<string, AgentQuestionField>();
  for (const [key, property] of properties) {
    const field = questionFieldFromProperty(key, property, required.has(key));
    if (!field) {
      if (required.has(key)) return null;
      continue;
    }
    const choiceKey = field.kind === "text" ? choiceKeyForText(key, property, choices) : null;
    const choice = choiceKey ? choices.get(choiceKey) : undefined;
    if (choice && !choice.otherKey) {
      choice.otherKey = key;
      continue;
    }
    if (field.kind === "choice") choices.set(key, field);
    if (field.kind === "choice" && codexMeta(property).isOther === true) {
      field.otherValue = field.options?.find((option) => option.value === CODEX_OTHER_OPTION)?.value;
      field.options = field.options?.filter((option) => option.value !== field.otherValue);
    }
    fields.push(field);
  }
  return fields.length ? { requestId: randomUUID(), message: params.message, fields } : null;
}
