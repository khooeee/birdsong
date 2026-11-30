import { listenForShortcutKey } from "../shortcuts/shortcutKeyListeners";
import { useEffect } from "react";
import { goToFileOpen } from "../goToFile/goToFileOpen";
import { dialogOpen } from "../shortcuts/dialogOpen";
import { inFilesMode } from "./inFilesMode";
import { wordWrapPreference } from "../editor/wordWrapPreference";
import { fileShortcutCommand } from "./fileShortcutCommand";

/** Capture Files shortcuts before the editor or session shortcuts see them. */
export function useFileShortcuts(): void {
  useEffect(() => {
    const onWordWrap = () => {
      if (!dialogOpen()) wordWrapPreference.toggle();
    };
    const onKey = (event: KeyboardEvent) => {
      if (!inFilesMode() || event.isComposing || event.defaultPrevented) return;
      const picking = goToFileOpen();
      if (dialogOpen() && !picking) return;
      const command = fileShortcutCommand(event);
      if (!command) return;
      event.preventDefault();
      event.stopPropagation();
      if (picking && command.id !== "goToFile") return;
      if (!event.repeat || command.repeats) window.dispatchEvent(new CustomEvent(command.event));
    };
    const stopListening = listenForShortcutKey(onKey, true);
    window.addEventListener("birdsong:toggle-word-wrap", onWordWrap);
    return () => {
      stopListening();
      window.removeEventListener("birdsong:toggle-word-wrap", onWordWrap);
    };
  }, []);
}
