import { useEffect, type RefObject } from "react";
import type { ActiveTabId } from "../../../shared/activeTabId";

/**
 * Reveal the active row on selection, when it moves to another section, or when jumping to a history match.
 */
export function useScrollActiveRailSession(
  scrollRef: RefObject<HTMLElement | null>,
  activeSessionId: ActiveTabId,
  activeSection: string | undefined,
  historyFocusKey: number | undefined,
): void {
  useEffect(() => {
    if (!activeSessionId) return;
    scrollRef.current
      ?.querySelector<HTMLElement>(".rail-session.active")
      ?.scrollIntoView({ block: "nearest" });
  }, [scrollRef, activeSessionId, activeSection, historyFocusKey]);
}
