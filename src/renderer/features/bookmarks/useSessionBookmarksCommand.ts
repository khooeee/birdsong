import { useEffect, useRef } from "react";
import { railModeStore } from "../explorer/railModeStore";

/** Runs `onOpen` for the Bookmarks shortcut and menu item, after showing the chat whose header holds the popover. */
export function useSessionBookmarksCommand(onOpen: () => void): void {
  const onOpenRef = useRef(onOpen);
  onOpenRef.current = onOpen;

  useEffect(() => {
    const run = () => {
      railModeStore.set("sessions");
      onOpenRef.current();
    };
    window.addEventListener("birdsong:open-bookmarks", run);
    return () => window.removeEventListener("birdsong:open-bookmarks", run);
  }, []);
}
