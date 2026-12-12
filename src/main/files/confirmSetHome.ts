import type { BrowserWindow } from "electron";
import { windowDialog } from "../dialogs/windowDialog";

/** Files from Finder or the `birdsong` command open in Home; when Home is off, offer Settings. True to open Settings → Home. */
export function confirmSetHome(win: BrowserWindow | null): Promise<boolean> {
  return windowDialog.confirm(win, {
    type: "info",
    action: "Open Settings",
    message: "Set a Home folder to open files in Birdsong.",
    detail: "Files from Finder and the terminal open in the Home session. Choose its folder and agent in Settings → Home, then open the files again.",
  });
}
