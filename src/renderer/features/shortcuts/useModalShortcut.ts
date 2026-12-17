import { useEffect, useEffectEvent } from "react";
import type { KeybindingId } from "../../../shared/keybindings/keybindings";
import { matchesKeybinding } from "./desktopKeybindings";
import { listenForShortcutKey } from "./shortcutKeyListeners";

/** Run a shortcut inside a modal. The app-wide shortcuts stand down while a modal is open, so the modal owns the key. */
export function useModalShortcut(key: KeybindingId, action: () => void): void {
  const run = useEffectEvent(action);
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (!matchesKeybinding(event, key)) return;
      if (event.defaultPrevented || event.isComposing) return;
      event.preventDefault();
      event.stopPropagation();
      if (!event.repeat) run();
    };
    return listenForShortcutKey(onKey, true);
  }, [key]);
}
