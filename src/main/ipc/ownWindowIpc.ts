import { ipcMain, type WebContents } from "electron";
import type { HostChannel } from "../../shared/desktopLink/ipcChannels";
import type { SessionView } from "../sessions/SessionView";
import type { HostHandler } from "./HostIpc";
import type { IpcCaller } from "./IpcCaller";
import { localCaller } from "./localCaller";

/** Also answers each `HostIpc` request when this computer's own window makes it, over Electron IPC. */
export function ownWindowIpc(mainView: () => SessionView): (channel: HostChannel, handler: HostHandler) => void {
  const callers = new WeakMap<WebContents, IpcCaller>();

  function callerOf(contents: WebContents): IpcCaller {
    const known = callers.get(contents);
    if (known) return known;
    const caller = localCaller(contents, mainView());
    callers.set(contents, caller);
    return caller;
  }

  return (channel, handler) => ipcMain.handle(channel, (event, ...args) => handler(callerOf(event.sender), ...args));
}
