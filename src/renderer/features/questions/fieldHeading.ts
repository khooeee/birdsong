import type { AgentQuestionField } from "../../../shared/agentQuestionField";

/**
 * Agents put the question and its short label in either slot. Show the longer text as the prompt, falling back
 * to the form's message when the field has no text of its own.
 */
export function fieldHeading(field: AgentQuestionField, message: string) {
  const texts = [field.title?.trim(), field.description?.trim()].filter((text): text is string => !!text);
  texts.sort((first, second) => first.length - second.length);
  const prompt = texts.at(-1) ?? message.trim();
  const chip = texts.length > 1 && texts[0] !== prompt ? texts[0] : undefined;
  const context = message.trim();
  return { prompt, chip, context: context !== prompt && context !== chip ? context : undefined };
}
