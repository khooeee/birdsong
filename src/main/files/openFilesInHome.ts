import * as fs from "node:fs/promises";
import type { BrowserWindow } from "electron";
import type { HomeFiles } from "../../shared/homeFiles";
import { revealWindow } from "../lifecycle/revealWindow";
import type { SessionManager } from "../sessions/SessionManager";
import { confirmSetHome } from "./confirmSetHome";

async function isFile(file: string): Promise<boolean> {
  return !!(await fs.stat(file).catch(() => null))?.isFile();
}

/** Show files from outside the app as tabs in Home's Files view; when Home is off, point to Settings → Home instead. */
export async function openFilesInHome(
  sessions: SessionManager,
  win: BrowserWindow | null,
  paths: readonly string[],
): Promise<void> {
  const files = (await Promise.all(paths.map(async (file) => (await isFile(file)) ? file : null)))
    .filter((file): file is string => file !== null);
  if (!files.length || !win || win.isDestroyed()) return;
  revealWindow(win);
  const home = (await sessions.home.open()) ? sessions.home.current() : undefined;
  if (!home) {
    if (await confirmSetHome(win)) win.webContents.send("settings:open", "home");
    return;
  }
  const payload: HomeFiles = { sessionId: home.id, paths: files };
  win.webContents.send("files:openInHome", payload);
}
