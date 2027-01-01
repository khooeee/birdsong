import * as fs from "node:fs/promises";
import type { BrowserWindow } from "electron";
import type { SessionFiles } from "../../shared/sessionFiles";
import { windowDialog } from "../dialogs/windowDialog";
import { revealWindow } from "../lifecycle/revealWindow";
import type { SessionManager } from "../sessions/SessionManager";

async function isFile(file: string): Promise<boolean> {
  return !!(await fs.stat(file).catch(() => null))?.isFile();
}

/** Show files from outside the app as tabs in the active session's Files view. */
export async function openFilesInSession(
  sessions: SessionManager,
  win: BrowserWindow | null,
  paths: readonly string[],
): Promise<void> {
  const files = (await Promise.all(paths.map(async (file) => (await isFile(file)) ? file : null)))
    .filter((file): file is string => file !== null);
  if (!files.length || !win || win.isDestroyed()) return;
  revealWindow(win);
  const { activeTabId } = sessions.list();
  const session = activeTabId ? sessions.getSession(activeTabId) : undefined;
  if (!session || session.sandbox) {
    await windowDialog.message(win, {
      type: "info",
      buttons: ["OK"],
      message: session?.sandbox
        ? "Switch to a local session to open files in Birdsong."
        : "Open a session to open files in Birdsong.",
      detail: session?.sandbox
        ? "Files from Finder and the terminal can’t open in an Agent 37 sandbox session. Switch to a local session, then open the files again."
        : "Files from Finder and the terminal open in the active session’s Files tab. Open or create a session, then open the files again.",
    });
    return;
  }
  const payload: SessionFiles = { sessionId: session.id, paths: files };
  win.webContents.send("files:openInSession", payload);
}
