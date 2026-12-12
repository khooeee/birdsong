import { useEffect } from "react";
import { railModeStore } from "../explorer/railModeStore";
import { voiceKeyPresence } from "../voice/voiceKeyPresence";
import { matchesKeybinding } from "./desktopKeybindings";
import { dialogOpen } from "./dialogOpen";
import { listenForShortcutKey } from "./shortcutKeyListeners";

export function useVoiceShortcut(sessionId: string | undefined): void {
  useEffect(() => {
    if (!sessionId) return;
    return listenForShortcutKey((event) => {
      if (event.defaultPrevented || !matchesKeybinding(event, "toggleVoice")) return;
      if (railModeStore.getSnapshot() !== "sessions" || !voiceKeyPresence.getSnapshot()) return;
      if (dialogOpen() || document.querySelector('[role="menu"]')) return;

      event.preventDefault();
      if (!event.repeat) void window.birdsong.toggleVoice(sessionId);
    });
  }, [sessionId]);
}
