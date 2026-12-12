import type { AgentQuestionField } from "../../../shared/agentQuestionField";

/**
 * How the card titles a field. Agents put the question and its short label in either slot (Claude: header then
 * question, Codex: question then header), so the shorter becomes the chip and the longer the prompt. A lone field's
 * only text is a chip: the question's message already asks it.
 */
export function fieldHeading(field: AgentQuestionField, lone: boolean): { chip?: string; prompt?: string } {
  const texts = [field.title, field.description].filter((text): text is string => !!text);
  if (texts.length === 2) {
    const [short, long] = texts[0]!.length <= texts[1]!.length ? texts : [texts[1]!, texts[0]!];
    return { chip: short, prompt: long };
  }
  if (!texts.length) return {};
  return lone ? { chip: texts[0] } : { prompt: texts[0] };
}
