import type { BrowserWindow } from "electron";
import { quitWarningDetail } from "./quitWarningDetail";
import { windowDialog } from "../dialogs/windowDialog";

/** Ask before quitting over running chats; resolves true to go ahead. */
export async function confirmQuit(
  win: BrowserWindow | null,
  runningChats: number,
): Promise<boolean> {
  const detail = quitWarningDetail(runningChats);
  if (!detail) return true;
  return windowDialog.confirm(win, {
    type: "warning",
    action: "Quit",
    message: "Quit Birdsong?",
    detail,
  });
}
