import { ipcRenderer } from "electron";
import type { IpcChannel } from "../shared/desktopLink/ipcChannels";

/** Ask main. Only listed channels compile, so each one says which computer answers it in a remote window. */
export function invoke(channel: IpcChannel, ...args: unknown[]): Promise<any> {
  return ipcRenderer.invoke(channel, ...args);
}
