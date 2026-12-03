import { useEffect, type RefObject } from "react";
import type { ActiveTabId } from "../../../shared/activeTabId";

/**
 * Keep the active session row visible inside the rail scroll container: when it becomes active,
 * and when pinning or unpinning moves it to the other group.
 */
export function useScrollActiveRailSession(
  scrollRef: RefObject<HTMLElement | null>,
  activeSessionId: ActiveTabId,
  activePinned: boolean,
): void {
  useEffect(() => {
    if (!activeSessionId) return;
    scrollRef.current
      ?.querySelector<HTMLElement>(".rail-session.active")
      ?.scrollIntoView({ block: "nearest" });
  }, [scrollRef, activeSessionId, activePinned]);
}
