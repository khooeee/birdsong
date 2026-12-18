import { listenForShortcutKey } from "../shortcuts/shortcutKeyListeners";
import { useEffect } from "react";
import { inFilesMode } from "./inFilesMode";
import { railModeStore } from "./railModeStore";
import { dialogOpen } from "../shortcuts/dialogOpen";
import { matchesKeybinding } from "../shortcuts/desktopKeybindings";
import { listenForWindowEvents } from "../shortcuts/listenForWindowEvents";
import { sendWindowEvent } from "../shortcuts/sendWindowEvent";

const selectSessions = () => railModeStore.set("sessions");
const selectFiles = () => railModeStore.set("files");
const selectDiff = () => railModeStore.set("diff");

/**
 * The mode shortcuts select Sessions, Files, or Diff directly.
 * Going to the prompt switches back to Sessions and repeats the command once shown.
 */
export function useRailModeShortcuts(): void {
  useEffect(() => {
    const toggle = () => {
      if (dialogOpen()) return;
      railModeStore.set(inFilesMode() ? "sessions" : "files");
    };
    const backToSessions = () => {
      if (dialogOpen()) return;
      if (railModeStore.getSnapshot() === "sessions") return;
      railModeStore.set("sessions");
      requestAnimationFrame(() => sendWindowEvent("birdsong:focus-prompt"));
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.defaultPrevented || event.isComposing || event.repeat || dialogOpen()) return;
      const select = matchesKeybinding(event, "selectSessions") ? selectSessions
        : matchesKeybinding(event, "selectFiles") ? selectFiles
        : matchesKeybinding(event, "selectDiff") ? selectDiff : undefined;
      if (!select || document.querySelector('[role="menu"]')) return;
      event.preventDefault();
      event.stopPropagation();
      select();
    };
    const stopEvents = listenForWindowEvents({
      "birdsong:toggle-explorer": toggle,
      "birdsong:focus-prompt": backToSessions,
      "birdsong:select-sessions": selectSessions,
      "birdsong:select-files": selectFiles,
      "birdsong:select-diff": selectDiff,
    });
    const stopKeys = listenForShortcutKey(onKey, true);
    return () => {
      stopEvents();
      stopKeys();
    };
  }, []);
}
