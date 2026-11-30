import { useEffect, useRef } from "react";
import { dialogOpen } from "./dialogOpen";
import { matchesKeybinding } from "./desktopKeybindings";
import { listenForShortcutKey } from "./shortcutKeyListeners";
import type { KeybindingId } from "../../../shared/keybindings/keybindings";

/** Focus while enabled, unless a dialog or menu is open. onFocus must be stable. */
export function useFocusShortcut(key: KeybindingId, enabled: boolean, onFocus: () => void): void {
  const enabledRef = useRef(enabled);
  enabledRef.current = enabled;

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (!matchesKeybinding(event, key) || event.repeat) return;
      if (event.defaultPrevented || event.isComposing) return;
      if (!enabledRef.current) return;
      if (dialogOpen()) return;
      if (document.querySelector('[role="menu"]')) return;

      event.preventDefault();
      event.stopPropagation();
      onFocus();
    };
    return listenForShortcutKey(onKey, true);
  }, [key, onFocus]);
}
