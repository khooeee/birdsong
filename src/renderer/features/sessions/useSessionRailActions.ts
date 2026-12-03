import { useCallback } from "react";
import { closeSessionSafely } from "../editor/closeSessionSafely";
import { forkSession } from "./forkSession";
import { setSessionPinned } from "./setSessionPinned";

/** Stable SessionRail IPC callbacks (avoid inline lambdas if the rail is memoized later). Pin and unpin also open the session. */
export function useSessionRailActions(selectTab: (id: string) => void) {
  const onCloseSession = useCallback((id: string) => {
    void closeSessionSafely(id);
  }, []);
  const onStop = useCallback((id: string) => {
    void window.birdsong.cancelPrompt(id).catch(console.error);
  }, []);
  const onRenameSession = useCallback((id: string, title: string) => {
    void window.birdsong.renameSession(id, title);
  }, []);
  const onPin = useCallback((id: string) => {
    setSessionPinned(id, true);
    selectTab(id);
  }, [selectTab]);
  const onUnpin = useCallback((id: string) => {
    setSessionPinned(id, false);
    selectTab(id);
  }, [selectTab]);

  return {
    onCloseSession,
    onStop,
    onRenameSession,
    onFork: forkSession,
    onPin,
    onUnpin,
  };
}
