import type { BrowserWindow } from "electron";
import { revealWindow } from "../lifecycle/revealWindow";
import { startupTimings } from "../lifecycle/startupTimings";
import type { SessionManager } from "../sessions/SessionManager";
import { createAppWindow } from "./createAppWindow";
import { loadAppPage } from "./loadAppPage";

type Deps = {
  sessions: SessionManager;
  /** The window in front, if any. */
  front: () => BrowserWindow | null;
  onOpened: (win: BrowserWindow) => void;
  onClosed: () => void;
};

/** The window with this computer's own sessions, which go on running while it is closed. */
export class OwnWindow {
  private win: BrowserWindow | null = null;
  private ready = false;
  private wanted = false;

  constructor(private readonly deps: Deps) {}

  /** Null while closed. */
  get current(): BrowserWindow | null {
    return this.win;
  }

  /** The sessions are loaded, so it can open. True when something already asked for it. */
  start(): boolean {
    this.ready = true;
    return this.wanted;
  }

  /** Open it if it is closed. Before `start`, it opens with the rest. */
  open(): void {
    this.wanted = true;
    if (!this.ready || this.win) return;
    const { sessions, front, onOpened, onClosed } = this.deps;
    const win = createAppWindow({
      title: "Birdsong", behind: front(), getKeybindings: () => sessions.getSettings().keybindings,
    });
    this.win = win;
    sessions.setWindow(win);
    win.on("closed", () => {
      this.win = null;
      sessions.setWindow(null);
      void sessions.newSessionDraft.discardFor(sessions.views.main).catch(() => undefined);
      onClosed();
    });
    startupTimings.mark("window.created");
    win.once("ready-to-show", () => startupTimings.mark("window.readyToShow"));
    win.once("show", () => startupTimings.mark("window.shown"));
    win.webContents.once("did-finish-load", () => startupTimings.mark("window.didFinishLoad"));
    onOpened(win);
    loadAppPage(win);
    startupTimings.mark("window.loadStarted");
  }

  /** Bring it to the front, opening it first if it was closed. */
  show(): void {
    if (this.win) revealWindow(this.win);
    else this.open();
  }
}
