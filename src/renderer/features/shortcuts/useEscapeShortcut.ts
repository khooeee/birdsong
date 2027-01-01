import { useEffect } from "react";
import type { Session } from "../../../shared/session";
import { composerDraftStore } from "../chat/composerDraftStore";
import { railModeStore } from "../explorer/railModeStore";
import { isSandboxStarting } from "../sessions/isSandboxStarting";
import { dialogOpen } from "./dialogOpen";
import { matchesKeybinding } from "./desktopKeybindings";
import { isBareEscape } from "./isBareEscape";
import { dispatchEscapeShortcuts } from "./shortcutKeyListeners";

/**
 * Handles Escape after focused controls, then gives unhandled presses to workspace shortcuts.
 * In Sessions mode it stops a running session, a sandbox starting or a message being sent first, then closes the find bar, then turn details.
 */
export function useEscapeShortcut({
  activeSession,
  blocked,
  findOpen,
  rightRailOpen,
  shellRunning,
  setFindOpen,
  setFindQuery,
  onCloseRightRail,
}: {
  activeSession: Session | null;
  blocked: boolean;
  findOpen: boolean;
  rightRailOpen: boolean;
  shellRunning: boolean;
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
        const stop = (sessionId: string) => {
          event.preventDefault();
          void window.birdsong.cancelPrompt(sessionId).catch(console.error);
        };
        const sending = !!activeSession && !!composerDraftStore.sendingMessage(activeSession.id);
        if (activeSession &&
            (activeSession.status === "running" || isSandboxStarting(activeSession) || shellRunning || sending) &&
            matchesKeybinding(event, "stopAgent")) {
          stop(activeSession.id);
          return;
        }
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
        if (activeSession?.status === "ready" && matchesKeybinding(event, "stopAgent")) {
          stop(activeSession.id);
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
    shellRunning,
    setFindOpen,
    setFindQuery,
    onCloseRightRail,
  ]);
}
