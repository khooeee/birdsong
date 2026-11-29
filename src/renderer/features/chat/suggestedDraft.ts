import type { PromptSuggestion } from "../../../shared/promptSuggestion";

/**
 * The composer text after a new prediction (`next`) replaces `previous`, or null to leave the draft alone.
 * Only an empty draft, or one still holding the previous prediction untouched, takes the new one.
 */
export function suggestedDraft(
  draft: string,
  previous: PromptSuggestion | undefined,
  next: PromptSuggestion | undefined,
): string | null {
  if (previous?.id === next?.id) return null;
  if (draft !== "" && draft !== previous?.text) return null;
  const text = next?.text ?? "";
  return text === draft ? null : text;
}
