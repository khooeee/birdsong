import type { HostChannel } from "../../shared/desktopLink/ipcChannels";
import type { IpcCaller } from "./IpcCaller";

// Like `ipcMain.handle`: each handler names the arguments its channel gets.
export type HostHandler = (caller: IpcCaller, ...args: any[]) => unknown;

/**
 * Requests about this computer's sessions, files and agents. They come from windows on other computers through `call`,
 * and in the desktop app also from its own window, through `onHandle`. Requests registered straight on Electron's
 * `ipcMain` stay out of other computers' reach.
 */
export class HostIpc {
  private readonly handlers = new Map<string, HostHandler>();

  /** `onHandle` hears of every channel as it is registered. */
  constructor(private readonly onHandle?: (channel: HostChannel, handler: HostHandler) => void) {}

  handle(channel: HostChannel, handler: HostHandler): void {
    this.handlers.set(channel, handler);
    this.onHandle?.(channel, handler);
  }

  /** Answer a window on another computer. */
  async call(caller: IpcCaller, channel: string, args: readonly unknown[]): Promise<unknown> {
    const handler = this.handlers.get(channel);
    if (!handler) throw new Error("The other computer runs a different version of Birdsong.");
    return handler(caller, ...args);
  }
}
