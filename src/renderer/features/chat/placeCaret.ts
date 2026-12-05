import type { RefObject } from "react";

/** Focus the prompt and put the caret at `at` once React has rendered the new draft. */
export function placeCaret(promptRef: RefObject<HTMLTextAreaElement | null>, at: number): void {
  requestAnimationFrame(() => {
    const el = promptRef.current;
    if (!el) return;
    el.focus();
    el.setSelectionRange(at, at);
  });
}
