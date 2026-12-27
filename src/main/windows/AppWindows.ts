import { nativeTheme, powerMonitor, type BrowserWindow, type WebContents } from "electron";
import { resolveThemeStyle } from "../../shared/resolveThemeStyle";
import type { Computers } from "../desktopClient/Computers";
import { RemoteWindow } from "../desktopClient/RemoteWindow";
import { confirmRendererUnsaved } from "../files/confirmRendererUnsaved";
import { revealWindow } from "../lifecycle/revealWindow";
import type { SessionManager } from "../sessions/SessionManager";
import { themeSettingsStore } from "../storage/themeSettingsStore";
import type { MicHolder } from "../voice/MicHolder";
import { openWindowsFile } from "./openWindowsFile";
import { OwnWindow } from "./OwnWindow";
import type { WindowMenuState } from "./WindowMenuState";

type Deps = {
  sessions: SessionManager;
  computers: Computers;
  mic: MicHolder;
  /** This computer's window closed, and with it the microphone and Bluetooth. */
  onOwnClosed: () => void;
  /** Another window came to the front, or what it shows changed. */
  onMenuState: () => void;
  /** Windows opened or closed. */
  onChanged: () => void;
};

/** Birdsong's windows: one for this computer, and one for each other computer it shows. The last to close quits the app. */
export class AppWindows {
  readonly own: OwnWindow;
  private readonly remote = new Map<string, RemoteWindow>();
  /** Most recently used first. */
  private order: BrowserWindow[] = [];
  /** Asking about unsaved files before they close. */
  private readonly closing = new Set<BrowserWindow>();

  constructor(private readonly deps: Deps) {
    this.own = new OwnWindow({
      sessions: deps.sessions,
      front: () => this.front,
      onOpened: (win) => this.opened(win),
      onClosed: deps.onOwnClosed,
    });
    deps.computers.subscribe((list) => {
      for (const { id } of list) {
        const computer = deps.computers.find(id);
        if (computer) this.remote.get(id)?.update(computer);
      }
    });
  }

  /** The window menus act on: the last one used. */
  get front(): BrowserWindow | null {
    return this.order[0] ?? null;
  }

  all(): readonly BrowserWindow[] {
    return this.order;
  }

  get menuState(): WindowMenuState {
    const remote = [...this.remote.values()].find(({ win }) => win === this.front);
    if (remote) return remote.menuState;
    const { sessions } = this.deps;
    const { pinned, unpinned } = sessions.list();
    return { railMode: sessions.getSettings().railMode, hasSessions: pinned.length + unpinned.length > 0 };
  }

  /** Open the windows from last time. Call once sessions and computers are loaded. */
  async restore(): Promise<void> {
    const { own, computers } = await openWindowsFile.read();
    const wanted = this.own.start();
    const known = computers.filter((id) => this.deps.computers.find(id));
    if (own || wanted || !known.length) this.own.open();
    for (const id of known) this.openRemote(id);
    // Its page starts these once it can show them.
    if (!this.own.current) this.deps.sessions.snoozes.startWatches();
    powerMonitor.on("resume", () => {
      for (const remote of this.remote.values()) remote.refresh();
    });
  }

  /** Show another computer's window, opening it if needed. */
  showRemote(id: string): void {
    const open = this.remote.get(id);
    if (open) revealWindow(open.win);
    else this.openRemote(id);
  }

  /** Close another computer's window, such as when its connection is removed. False when its files keep it open. */
  async closeRemote(id: string): Promise<boolean> {
    const open = this.remote.get(id);
    if (!open) return true;
    if (this.order.length === 1) this.own.open();
    return this.settleAndClose(open.win);
  }

  /** The user is closing a window. False for the last one, which quits the app. */
  closeOne(win: BrowserWindow): boolean {
    if (!this.order.some((other) => other !== win)) return false;
    void this.settleAndClose(win);
    return true;
  }

  /** Let the user save files in every window before quitting. False when they cancel. */
  async settleUnsaved(): Promise<boolean> {
    for (const win of [...this.order]) if (!(await confirmRendererUnsaved(win))) return false;
    return true;
  }

  /** Keep every native background in sync with the saved or system appearance. */
  applyTheme(): void {
    const { colors } = resolveThemeStyle(themeSettingsStore.get(), nativeTheme.shouldUseDarkColors);
    for (const win of this.order) win.setBackgroundColor(colors.background);
  }

  /** One window saved a new theme; the others take it too. */
  shareTheme(from: WebContents): void {
    this.applyTheme();
    for (const { webContents } of this.order) {
      if (webContents !== from) webContents.send("theme:changed", themeSettingsStore.get());
    }
  }

  private openRemote(id: string): void {
    const { computers, sessions, mic, onMenuState } = this.deps;
    const computer = computers.find(id);
    if (!computer) throw new Error("That connection no longer exists.");
    const remote = new RemoteWindow({ id, computer, sessions, mic, behind: this.front, onMenuState });
    this.remote.set(id, remote);
    remote.win.on("closed", () => this.remote.delete(id));
    this.opened(remote.win);
  }

  private opened(win: BrowserWindow): void {
    this.order = [win, ...this.order];
    win.on("focus", () => {
      this.order = [win, ...this.order.filter((other) => other !== win)];
      this.deps.onMenuState();
    });
    win.on("closed", () => {
      this.order = this.order.filter((other) => other !== win);
      if (this.order.length) this.deps.onChanged();
    });
    this.remember();
    this.deps.onChanged();
  }

  /** For the next launch. Not called for windows that close because the app quits, so those open again. */
  private remember(): void {
    openWindowsFile.write({ own: !!this.own.current, computers: [...this.remote.keys()] });
  }

  private async settleAndClose(win: BrowserWindow): Promise<boolean> {
    if (this.closing.has(win)) return false;
    this.closing.add(win);
    const settled = await confirmRendererUnsaved(win);
    this.closing.delete(win);
    if (!settled) return false;
    if (!win.isDestroyed()) win.destroy();
    this.remember();
    return true;
  }
}
