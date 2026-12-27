import type { Session } from "../../shared/session";
import type { HostIpc } from "../ipc/HostIpc";
import type { IpcCaller } from "../ipc/IpcCaller";
import { findInFiles } from "./findInFiles";

/** Each window has at most one disk search running. New queries cancel the previous scan. */
export function registerFindInFilesIpc(ipc: HostIpc, sessionOf: (id: string) => Session): void {
  const searches = new WeakMap<IpcCaller, AbortController>();
  ipc.handle("files:search", async (caller, id: string, query: string, matchCase: boolean) => {
    searches.get(caller)?.abort();
    const controller = new AbortController();
    searches.set(caller, controller);
    try {
      return await findInFiles(sessionOf(id).workingFolders, query, matchCase, controller.signal);
    } finally {
      if (searches.get(caller) === controller) searches.delete(caller);
    }
  });
  ipc.handle("files:stopSearch", (caller) => {
    searches.get(caller)?.abort();
    searches.delete(caller);
  });
}
