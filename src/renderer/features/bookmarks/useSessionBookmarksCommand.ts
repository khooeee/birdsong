import { useEffect, useRef } from "react";
import { railModeStore } from "../explorer/railModeStore";
import { listenForWindowEvents } from "../shortcuts/listenForWindowEvents";

/** Runs `onOpen` for the Bookmarks shortcut and menu item, after showing the chat whose header holds the popover. */
export function useSessionBookmarksCommand(onOpen: () => void): void {
  const onOpenRef = useRef(onOpen);
  onOpenRef.current = onOpen;

  useEffect(() => {
    const run = () => {
      railModeStore.set("sessions");
      onOpenRef.current();
    };
    return listenForWindowEvents({ "birdsong:open-bookmarks": run });
  }, []);
}
