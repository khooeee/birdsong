import { useEffect, useEffectEvent } from "react";
import type { KeybindingId } from "../../../shared/keybindings/keybindings";
import { matchesKeybinding } from "./desktopKeybindings";
import { listenForShortcutKey } from "./shortcutKeyListeners";

/**
 * Run a shortcut inside a modal. The app-wide shortcuts stand down while a modal is open, so the modal owns the key.
 * The key is left alone while `available` returns false.
 */
export function useModalShortcut(key: KeybindingId, action: () => void, available: () => boolean = () => true): void {
  const run = useEffectEvent(action);
  const canRun = useEffectEvent(available);
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (!matchesKeybinding(event, key)) return;
      if (event.defaultPrevented || event.isComposing || !canRun()) return;
      event.preventDefault();
      event.stopPropagation();
      if (!event.repeat) run();
    };
    return listenForShortcutKey(onKey, true);
  }, [key]);
}
