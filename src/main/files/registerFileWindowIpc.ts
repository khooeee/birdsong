import { BrowserWindow, ipcMain } from "electron";
import { showFileContextMenu } from "../contextMenus/showFileContextMenu";
import type { SessionManager } from "../sessions/SessionManager";
import { confirmUnsavedChanges } from "./confirmUnsavedChanges";
import { menuPaths } from "./menuPaths";
import { pickSaveFile } from "./pickSaveFile";
import { pickSessionFile } from "./pickSessionFile";

/** The explorer's native menus and dialogs, which only this computer's windows can show. */
export function registerFileWindowIpc(sessions: SessionManager): void {
  const sessionOf = (sessionId: string) => {
    const session = sessions.getSession(sessionId);
    if (!session) throw new Error("This agent session no longer exists.");
    return session;
  };
  ipcMain.handle("files:pick", (event, sessionId: string) =>
    pickSessionFile(BrowserWindow.fromWebContents(event.sender), sessionOf(sessionId).cwd),
  );
  ipcMain.handle("files:contextMenu", (event, sessionId: string, relPath: string, canAdd: boolean) => {
    const { root, file } = menuPaths(sessionOf(sessionId), relPath);
    return showFileContextMenu(BrowserWindow.fromWebContents(event.sender), root, file, canAdd);
  });
  ipcMain.handle("files:pickSave", (event, sessionId: string, suggested: string) =>
    pickSaveFile(BrowserWindow.fromWebContents(event.sender), sessionOf(sessionId).cwd, suggested),
  );
  ipcMain.handle("files:confirmUnsaved", (event, names: string[]) =>
    confirmUnsavedChanges(BrowserWindow.fromWebContents(event.sender), names),
  );
}
