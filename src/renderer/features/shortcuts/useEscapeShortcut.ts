import { useEffect } from "react";
import type { Session } from "../../../shared/session";
import { railModeStore } from "../explorer/railModeStore";
import { dialogOpen } from "./dialogOpen";
import { matchesKeybinding } from "./desktopKeybindings";
import { isBareEscape } from "./isBareEscape";
import { dispatchEscapeShortcuts } from "./shortcutKeyListeners";

/** Handles Escape after focused controls, then gives unhandled presses to workspace shortcuts. */
export function useEscapeShortcut({
  activeSession,
  blocked,
  findOpen,
  rightRailOpen,
  setFindOpen,
  setFindQuery,
  onCloseRightRail,
}: {
  activeSession: Session | null;
  blocked: boolean;
  findOpen: boolean;
  rightRailOpen: boolean;
  setFindOpen: (open: boolean) => void;
  setFindQuery: (query: string) => void;
  onCloseRightRail: () => void;
}): void {
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.defaultPrevented || event.repeat || event.isComposing || blocked || dialogOpen()) return;
      if (document.querySelector('[role="menu"]')) return;
      const escape = isBareEscape(event);
      if (railModeStore.getSnapshot() === "sessions") {
        if (escape && findOpen) {
          event.preventDefault();
          setFindOpen(false);
          setFindQuery("");
          return;
        }
        if (escape && rightRailOpen) {
          event.preventDefault();
          onCloseRightRail();
          return;
        }
        // ACP v1 can leave a session marked ready while the agent does work it started on its own.
        if (activeSession && (activeSession.status === "running" || activeSession.status === "ready") &&
            matchesKeybinding(event, "stopAgent")) {
          event.preventDefault();
          void window.birdsong.cancelPrompt(activeSession.id).catch(console.error);
          return;
        }
      }
      if (escape) dispatchEscapeShortcuts(event);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [
    activeSession,
    blocked,
    findOpen,
    rightRailOpen,
    setFindOpen,
    setFindQuery,
    onCloseRightRail,
  ]);
}
