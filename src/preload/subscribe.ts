import { ipcRenderer } from "electron";
import type { BirdsongEvents } from "../shared/birdsongEvents";

/** Hear one of main's events; returns an unsubscribe. */
export function subscribe<K extends keyof BirdsongEvents>(channel: K, cb: (payload: BirdsongEvents[K]) => void): () => void {
  const listener = (_event: Electron.IpcRendererEvent, payload: BirdsongEvents[K]) => cb(payload);
  ipcRenderer.on(channel, listener);
  return () => ipcRenderer.removeListener(channel, listener);
}
