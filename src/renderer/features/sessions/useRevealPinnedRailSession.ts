import { useEffect, type RefObject } from "react";
import type { Session } from "../../../shared/session";
import { railPinReveal } from "./railPinReveal";

/** After the user pins or unpins a session, scroll its row into view at its new place in the rail. */
export function useRevealPinnedRailSession(
  scrollRef: RefObject<HTMLElement | null>,
  pinned: Session[],
  unpinned: Session[],
): void {
  useEffect(() => {
    const id = railPinReveal.takeMoved(pinned, unpinned);
    if (!id) return;
    scrollRef.current
      ?.querySelector<HTMLElement>(`.rail-session[data-session-id="${CSS.escape(id)}"]`)
      ?.scrollIntoView({ block: "nearest" });
  }, [scrollRef, pinned, unpinned]);
}
