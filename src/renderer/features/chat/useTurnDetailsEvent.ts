import { useEffect } from "react";
import { listenForWindowEvents } from "../shortcuts/listenForWindowEvents";

type OpenRightRail = (turnId: string, focusEventId?: string) => void;

/** Toggle the right rail for `birdsong:turn-details` events (sent from main via preload). */
export function useTurnDetailsEvent(toggleRightRail: OpenRightRail): void {
  useEffect(() => listenForWindowEvents({
    "birdsong:turn-details": ({ turnId, eventId }) => {
      if (turnId && eventId) toggleRightRail(turnId, eventId);
    },
  }), [toggleRightRail]);
}
