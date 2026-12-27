import { ipcMain, type WebContents } from "electron";
import type { HostChannel } from "../../shared/desktopLink/ipcChannels";
import type { SessionView } from "../sessions/SessionView";
import type { IpcCaller } from "./IpcCaller";
import { localCaller } from "./localCaller";

// Like `ipcMain.handle`: each handler names the arguments its channel gets.
type Handler = (caller: IpcCaller, ...args: any[]) => unknown;

/**
 * Requests about this computer's sessions, files and agents. They come from its own window over Electron IPC, and from
 * windows on other computers through `call`. Requests registered straight on `ipcMain` stay out of their reach.
 */
export class HostIpc {
  private readonly handlers = new Map<string, Handler>();
  private readonly callers = new WeakMap<WebContents, IpcCaller>();

  constructor(private readonly mainView: SessionView) {}

  handle(channel: HostChannel, handler: Handler): void {
    this.handlers.set(channel, handler);
    ipcMain.handle(channel, (event, ...args) => handler(this.callerOf(event.sender), ...args));
  }

  /** Answer a window on another computer. */
  async call(caller: IpcCaller, channel: string, args: readonly unknown[]): Promise<unknown> {
    const handler = this.handlers.get(channel);
    if (!handler) throw new Error("The other computer runs a different version of Birdsong.");
    return handler(caller, ...args);
  }

  private callerOf(contents: WebContents): IpcCaller {
    const known = this.callers.get(contents);
    if (known) return known;
    const caller = localCaller(contents, this.mainView);
    this.callers.set(contents, caller);
    return caller;
  }
}
