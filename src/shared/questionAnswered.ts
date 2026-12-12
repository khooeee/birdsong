import type { AgentQuestionField } from "./agentQuestionField";

/** Every required field has an answer: a value, or for a choice the user's own words. */
export function questionAnswered(fields: AgentQuestionField[], content: Record<string, unknown>): boolean {
  return fields.every((field) =>
    !field.required || content[field.key] !== undefined || (!!field.otherKey && content[field.otherKey] !== undefined));
}
