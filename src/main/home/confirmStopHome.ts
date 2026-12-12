import type { BrowserWindow } from "electron";
import { windowDialog } from "../dialogs/windowDialog";

/** Ask before replacing a Home chat mid-turn; true to go ahead and stop it. */
export function confirmStopHome(win: BrowserWindow | null, action: string): Promise<boolean> {
  return windowDialog.confirm(win, {
    type: "warning",
    action,
    defaultCancel: true,
    message: "Home is working.",
    detail: "This stops its turn and starts a new Home chat. Find in History still has the old one.",
  });
}
