import { BrowserWindow, type WebContents } from "electron";
import { windowDialog } from "../dialogs/windowDialog";
import type { SessionView } from "../sessions/SessionView";
import type { IpcCaller } from "./IpcCaller";

/** This computer's own window, as the caller of a request. */
export function localCaller(contents: WebContents, view: SessionView): IpcCaller {
  const closing = new AbortController();
  contents.once("destroyed", () => closing.abort());
  return {
    remote: false,
    view,
    closed: closing.signal,
    send(channel, payload) {
      if (!contents.isDestroyed()) contents.send(channel, payload);
    },
    confirm: (question) => windowDialog.confirm(BrowserWindow.fromWebContents(contents), question),
  };
}
