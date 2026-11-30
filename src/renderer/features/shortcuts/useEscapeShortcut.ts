import { useEffect } from "react";
import type { Session } from "../../../shared/session";
import { railModeStore } from "../explorer/railModeStore";
import { dialogOpen } from "./dialogOpen";
import { chordFromEvent, matchesKeybinding } from "./desktopKeybindings";

/**
 * Escape closes Find, else stops the running agent, else closes the right rail, else stops an idle agent.
 * Does nothing in File Explorer mode.
 */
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
      if (dialogOpen()) return;
      const escape = chordFromEvent(event) === "Escape";
      const stop = matchesKeybinding(event, "stopAgent");
      if (!escape && !stop) return;
      if (event.defaultPrevented || event.repeat || event.isComposing || blocked) return;
      // The chat is hidden in File Explorer mode; Escape there belongs to the editor.
      if (railModeStore.getSnapshot() !== "sessions") return;
      if (document.querySelector('[role="menu"]')) return;
      if (escape && findOpen) {
        setFindOpen(false);
        setFindQuery("");
        return;
      }
      if (stop && activeSession?.status === "running") {
        event.preventDefault();
        void window.birdsong.cancelPrompt(activeSession.id).catch(console.error);
        return;
      }
      if (escape && rightRailOpen) {
        event.preventDefault();
        onCloseRightRail();
        return;
      }
      // Like Claude Code's Esc: also stops work the agent started on its own, which ACP v1 does not report as running.
      if (stop && activeSession?.status === "ready") {
        event.preventDefault();
        void window.birdsong.cancelPrompt(activeSession.id).catch(console.error);
      }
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
