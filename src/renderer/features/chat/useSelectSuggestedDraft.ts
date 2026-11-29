import { useEffect, useRef, type RefObject } from "react";
import type { PromptSuggestion } from "../../../shared/promptSuggestion";

/**
 * Select a prompt suggestion once it fills the composer, so Enter sends it and typing replaces it.
 * Once per prediction: editing the text back to the suggestion leaves the caret alone.
 */
export function useSelectSuggestedDraft(
  promptRef: RefObject<HTMLTextAreaElement | null>,
  sessionId: string,
  draft: string,
  suggestion: PromptSuggestion | undefined,
): void {
  const selected = useRef<string | null>(null);
  useEffect(() => {
    const el = promptRef.current;
    if (!el || !suggestion || draft !== suggestion.text) return;
    const key = `${sessionId}:${suggestion.id}`;
    if (selected.current === key) return;
    selected.current = key;
    el.setSelectionRange(0, draft.length);
  }, [promptRef, sessionId, draft, suggestion]);
}
