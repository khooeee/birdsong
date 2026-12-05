import { isMac } from "./isMac";
import { previousWordEnd } from "./previousWordEnd";

/**
 * Works around a Chromium bug: in a textarea, Option+Left (with or without Shift)
 * right after a newline never moves. Do that one move ourselves, to the end of the last word
 * on an earlier line; from there Chromium's own word-left takes over.
 * Capture phase, so controls that stop key propagation (like rail rename) still get the fix.
 */
export function installTextareaWordLeftWorkaround(): void {
  if (!isMac) return;
  window.addEventListener("keydown", (event) => {
    const el = event.target;
    if (!(el instanceof HTMLTextAreaElement) || event.defaultPrevented || event.isComposing) return;
    if (event.key !== "ArrowLeft" || !event.altKey || event.metaKey || event.ctrlKey) return;
    const { selectionStart: start, selectionEnd: end, value } = el;
    const movingEnd = event.shiftKey && start !== end && el.selectionDirection === "forward";
    const focus = movingEnd ? end : start;
    if (value[focus - 1] !== "\n") return;
    event.preventDefault();
    const target = previousWordEnd(value, focus);
    if (!event.shiftKey) {
      el.setSelectionRange(target, target);
      return;
    }
    const anchor = movingEnd ? start : end;
    el.setSelectionRange(Math.min(anchor, target), Math.max(anchor, target), target < anchor ? "backward" : "forward");
  }, true);
}
