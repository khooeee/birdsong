import type { AgentQuestion } from "../../../shared/agentQuestion";
import type { AgentQuestionField } from "../../../shared/agentQuestionField";
import type { AgentQuestionReply } from "../../../shared/agentQuestionReply";

/** The user is answering `question.fields[index]`; earlier answers are in `content`. */
export type QuestionAsk = {
  question: AgentQuestion;
  index: number;
  content: Record<string, string | string[] | number | boolean>;
};

export function newQuestionAsk(question: AgentQuestion): QuestionAsk {
  return { question, index: 0, content: {} };
}

/** Phrases that decline the whole question instead of answering a field. */
const DECLINE = /^(?:skip|never ?mind|no idea|don'?t know|dunno|pass|not sure|maybe later|forget it)[.!?\s]*$/i;

function isDecline(text: string): boolean {
  return DECLINE.test(text.trim());
}

function norm(text: string): string {
  return text.toLowerCase().replace(/[\s.,!?'"-]+/g, " ").trim();
}

/** The spoken prompt for one field: its question, the choices, and how to answer. */
function fieldPrompt(field: AgentQuestionField): string {
  const what = field.title || field.description || field.key;
  if (field.kind === "choice" && field.options?.length) {
    const labels = field.options.map((option) => option.label).join(", ");
    const own = field.otherKey ? ", or say your own answer" : "";
    return `${what}. Options: ${labels}${own}.`;
  }
  if (field.kind === "boolean") return `${what}. Yes or no?`;
  return `${what}. What should it be?`;
}

/** What to say when the agent asks: the message once, then the current field's prompt. */
export function questionPrompt(ask: QuestionAsk): string {
  const field = ask.question.fields[ask.index];
  const head = ask.index === 0 ? `${ask.question.message} ` : "";
  return `${head}${field ? fieldPrompt(field) : "How would you like to answer?"}`;
}

function matchOption(field: AgentQuestionField, text: string): string[] {
  const said = norm(text);
  const hits = (field.options ?? []).filter((option) => {
    const label = norm(option.label);
    const value = norm(option.value);
    return said === label || said === value || (label.length > 2 && said.includes(label)) || (said.length > 2 && label.includes(said));
  });
  return hits.map((option) => option.value);
}

/** One spoken answer for `field`; null when nothing matched and the prompt should repeat. */
function fieldAnswer(field: AgentQuestionField, text: string): Record<string, string | string[] | number | boolean> | null {
  const trimmed = text.trim();
  if (field.kind === "choice") {
    const chosen = field.multiple ? trimmed.split(/\s*(?:,| and | & )\s*/i).flatMap((part) => matchOption(field, part)) : matchOption(field, trimmed);
    const unique = [...new Set(chosen)];
    const content: Record<string, string | string[] | number | boolean> = {};
    if (unique.length) content[field.key] = field.multiple ? unique : unique[0]!;
    // Free words with no matching option are the "other" answer when the form allows it.
    if (field.otherKey && trimmed && !unique.length) {
      content[field.otherKey] = trimmed;
      if (field.otherValue) content[field.key] = field.otherValue;
      return content;
    }
    return unique.length ? content : null;
  }
  if (field.kind === "boolean") {
    if (/^(?:yes|yeah|yep|yup|true|sure|correct|right|affirmative)\b/i.test(trimmed)) return { [field.key]: true };
    if (/^(?:no|nope|false|negative|incorrect|wrong)\b/i.test(trimmed)) return { [field.key]: false };
    return null;
  }
  if (field.kind === "text") return trimmed ? { [field.key]: trimmed } : null;
  const digits = trimmed.match(/-?\d+(?:\.\d+)?/);
  if (!digits) return null;
  const value = field.kind === "integer" ? parseInt(digits[0], 10) : parseFloat(digits[0]);
  return Number.isFinite(value) ? { [field.key]: value } : null;
}

export type AskResult =
  | { type: "retry" }
  | { type: "decline" }
  | { type: "advance"; ask: QuestionAsk }
  | { type: "reply"; reply: AgentQuestionReply };

/** Fold one transcript into the ask; `reply` means every field has an answer (or the user declined). */
export function answerQuestionAsk(ask: QuestionAsk, transcript: string): AskResult {
  if (isDecline(transcript)) return { type: "decline" };
  const field = ask.question.fields[ask.index];
  if (!field) return { type: "reply", reply: { action: "accept", content: ask.content } };
  const answer = fieldAnswer(field, transcript);
  if (!answer) return { type: "retry" };
  const content = { ...ask.content, ...answer };
  const next = ask.index + 1;
  if (next < ask.question.fields.length) return { type: "advance", ask: { ...ask, index: next, content } };
  return { type: "reply", reply: { action: "accept", content } };
}
