import { useCallback, useRef } from "react";
import type { RailMode } from "../../../shared/railMode";
import { railModeStore } from "../explorer/railModeStore";
import type { Workspace } from "./Workspace";

/**
 * Show Home in the given mode: ⌘1 in Sessions mode, ⌘2 in Files mode. Pressed again there, it returns to the
 * previous session in that mode.
 */
export function useHomeToggle(workspace: Workspace): (target: RailMode) => void {
  const latest = useRef(workspace);
  latest.current = workspace;
  // The session to return to. Updated whenever the open session is not Home, including clicks.
  const previous = useRef<string | null>(null);
  if (workspace.activeTabId && !workspace.activeSession?.home) previous.current = workspace.activeTabId;

  return useCallback((target) => {
    const { pinned, unpinned, activeTabId, selectTab, blocked } = latest.current;
    if (blocked) return;
    const sessions = [...pinned, ...unpinned];
    const home = sessions.find((session) => session.home);
    if (home && activeTabId === home.id && railModeStore.getSnapshot() === target) {
      const back = previous.current;
      if (back && sessions.some((session) => session.id === back)) selectTab(back);
      return;
    }
    void window.birdsong.openHome().then((opened) => {
      if (opened) railModeStore.set(target);
    });
  }, []);
}
