import { requestPromptFocus } from "./paneFocus";

/** Return focus to the element that had it, or to the prompt once that element is gone. */
export function restoreFocus(target: Element | null): void {
  if (target instanceof HTMLElement && target !== document.body && target.isConnected) {
    target.focus({ preventScroll: true });
  } else {
    requestPromptFocus();
  }
}
