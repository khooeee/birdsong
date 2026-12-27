import { ipcMain, type BrowserWindow } from "electron";
import type { Cores3Event } from "../../shared/cores3Event";
import { isRecord } from "../../shared/isRecord";
import type { Cores3Link } from "./Cores3Link";

/** Renderer ↔ main channels for the CoreS3's Bluetooth link and its Settings. Only this computer's window, `getWindow`, holds the link. */
export function registerCores3Ipc(link: Cores3Link, getWindow: () => BrowserWindow | null): void {
  ipcMain.on("cores3:event", (e, event: unknown) => {
    if (e.sender === getWindow()?.webContents && isRecord(event) && typeof event.type === "string") link.handle(e.sender, event as Cores3Event);
  });
  ipcMain.handle("cores3:status", () => link.status());
  ipcMain.handle("cores3:pair", () => link.pair());
  ipcMain.handle("cores3:forget", () => link.forget());
}
