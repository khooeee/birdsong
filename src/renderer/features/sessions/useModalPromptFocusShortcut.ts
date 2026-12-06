import { useEffect, type RefObject } from "react";
import { matchesKeybinding } from "../shortcuts/desktopKeybindings";
import { listenForShortcutKey } from "../shortcuts/shortcutKeyListeners";

/**
 * Focus Prompt (Cmd/Ctrl+I) inside a modal: focuses the modal's prompt field.
 * The app-wide shortcut stands down while a modal is open, so the modal owns the key.
 */
export function useModalPromptFocusShortcut(fieldRef: RefObject<HTMLElement | null>): void {
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (!matchesKeybinding(event, "focusPrompt")) return;
      if (event.defaultPrevented || event.isComposing) return;
      event.preventDefault();
      event.stopPropagation();
      if (!event.repeat) fieldRef.current?.focus();
    };
    return listenForShortcutKey(onKey, true);
  }, [fieldRef]);
}
