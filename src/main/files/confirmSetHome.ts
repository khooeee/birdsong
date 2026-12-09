import type { BrowserWindow } from "electron";
import { windowDialog } from "../dialogs/windowDialog";

/** Files from Finder open in Home; when Home is off, offer Settings. True to open Settings → Home. */
export async function confirmSetHome(win: BrowserWindow | null): Promise<boolean> {
  const options: Electron.MessageBoxOptions = {
    type: "info",
    buttons: ["Open Settings", "Cancel"],
    defaultId: 0,
    cancelId: 1,
    message: "Set a Home folder to open files from Finder.",
    detail: "Files from Finder open in the Home session. Choose its folder and agent in Settings → Home, then open the files again.",
  };
  const { response } = await windowDialog.message(win, options);
  return response === 0;
}
