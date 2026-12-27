import { useCallback, useRef, useState } from "react";
import type { ActiveTabId } from "../../../shared/activeTabId";
import { railModeStore } from "../explorer/railModeStore";

/**
 * The session on screen. A click shows it at once, before main has loaded it; everything else follows main. Until main
 * has answered the last click, its updates can still name an earlier one, so they wait.
 */
export function useActiveTab() {
  const [activeTabId, setActiveTabId] = useState<ActiveTabId>(null);
  /** Undefined until the first session list arrives. */
  const shown = useRef<ActiveTabId | undefined>(undefined);
  const inMain = useRef<ActiveTabId>(null);
  const unanswered = useRef(0);

  const show = useCallback((id: ActiveTabId) => {
    if (shown.current !== undefined && shown.current !== id) railModeStore.set("sessions");
    shown.current = id;
    setActiveTabId(id);
  }, []);

  /** Take main's selection from a session list. */
  const followMain = useCallback((id: ActiveTabId) => {
    inMain.current = id;
    if (unanswered.current === 0) show(id);
  }, [show]);

  const selectSession = useCallback((id: string) => {
    show(id);
    unanswered.current++;
    void window.birdsong.setActiveTab(id).catch(console.error).finally(() => {
      if (--unanswered.current === 0) show(inMain.current);
    });
  }, [show]);

  return { activeTabId, followMain, selectSession };
}
