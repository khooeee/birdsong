import { app, ipcMain, type BrowserWindow, type WebContents } from "electron";
import type { SessionManager } from "../sessions/SessionManager";
import { openFinderFiles } from "./openFinderFiles";

/** Finder sends one `open-file` per file in a selection; wait this long so they open together. */
const GATHER_MS = 50;

/**
 * Open files Finder hands to Birdsong (Open With, or a drop on the Dock icon).
 * When they launch Birdsong, macOS sends them before `ready`, so install this first.
 * Files wait until the renderer says it is listening.
 */
export function installFinderOpen(sessions: SessionManager, getWindow: () => BrowserWindow | null): void {
  let pending: string[] = [];
  let listener: WebContents | null = null;
  let timer: NodeJS.Timeout | null = null;
  let queue: Promise<void> = Promise.resolve();
  const watched = new WeakSet<WebContents>();

  const flush = () => {
    timer = null;
    if (!listener || listener.isDestroyed() || !pending.length) return;
    const paths = pending;
    pending = [];
    queue = queue
      .then(() => openFinderFiles(sessions, getWindow(), paths))
      .catch((error: unknown) => console.error("[finder] open failed:", error));
  };
  const schedule = () => {
    if (timer) clearTimeout(timer);
    timer = setTimeout(flush, GATHER_MS);
  };

  app.on("open-file", (event, file) => {
    event.preventDefault();
    pending.push(file);
    schedule();
  });

  ipcMain.handle("files:finderReady", (event) => {
    const sender = event.sender;
    listener = sender;
    if (!watched.has(sender)) {
      watched.add(sender);
      // A reload drops the renderer's subscription; hold files until it asks again.
      sender.on("did-start-loading", () => {
        if (listener === sender) listener = null;
      });
    }
    schedule();
  });
}
