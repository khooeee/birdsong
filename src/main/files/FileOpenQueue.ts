import { ipcMain, type WebContents } from "electron";
import type { SessionManager } from "../sessions/SessionManager";
import type { OwnWindow } from "../windows/OwnWindow";
import { openFilesInSession } from "./openFilesInSession";

/** Finder sends one event per file in a selection; wait this long so they open together. */
const GATHER_MS = 50;

/**
 * Files to open in the active session from outside the app: Finder or the `birdsong` command.
 * They open this computer's window if it is closed, and wait until its page says it is listening.
 */
export class FileOpenQueue {
  private pending: string[] = [];
  private listener: WebContents | null = null;
  private timer: NodeJS.Timeout | null = null;
  private opening: Promise<void> = Promise.resolve();
  private watched = new WeakSet<WebContents>();

  constructor(
    private sessions: SessionManager,
    private ownWindow: OwnWindow,
  ) {
    ipcMain.handle("files:openFilesReady", (event) => this.listen(event.sender));
  }

  /** Open these absolute paths, once the renderer can show them. */
  add(paths: readonly string[]): void {
    this.pending.push(...paths);
    this.ownWindow.open();
    this.schedule();
  }

  private listen(sender: WebContents): void {
    this.listener = sender;
    if (!this.watched.has(sender)) {
      this.watched.add(sender);
      // A reload drops the renderer's subscription; hold files until it asks again.
      sender.on("did-start-loading", () => {
        if (this.listener === sender) this.listener = null;
      });
    }
    this.schedule();
  }

  private schedule(): void {
    if (this.timer) clearTimeout(this.timer);
    this.timer = setTimeout(() => this.flush(), GATHER_MS);
  }

  private flush(): void {
    this.timer = null;
    if (!this.listener || this.listener.isDestroyed() || !this.pending.length) return;
    const paths = this.pending;
    this.pending = [];
    this.opening = this.opening
      .then(() => openFilesInSession(this.sessions, this.ownWindow.current, paths))
      .catch((error: unknown) => console.error("[files] open in session failed:", error));
  }
}
