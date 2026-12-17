import { useEffect } from "react";
import { dialogOpen } from "./dialogOpen";
import { listenForWindowEvents } from "./listenForWindowEvents";
import { sendWindowEvent } from "./sendWindowEvent";

/**
 * Session and File menu clicks arrive as `birdsong:menu-command` (sent from main via preload) naming
 * the window event the command stands for. They stand down while a dialog or modal is open.
 */
export function useMenuCommands(): void {
  useEffect(() => listenForWindowEvents({
    "birdsong:menu-command": (command) => {
      if (!dialogOpen()) sendWindowEvent(command);
    },
  }), []);
}
