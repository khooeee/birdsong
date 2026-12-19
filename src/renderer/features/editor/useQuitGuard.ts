import { useEffect } from "react";
import { composerDraftStore } from "../chat/composerDraftStore";
import { explorerPersistence } from "../explorer/explorerPersistence";

/** Before the app quits: settle unsaved files (main waits for the answer) and write pending explorer state and composer drafts. */
export function useQuitGuard(): void {
  useEffect(() => window.birdsong.onPrepareQuit(({ requestId }) => {
    void Promise.all([import("./fileBufferStore"), import("./resolveUnsavedFiles")])
      .then(([{ fileBufferStore }, { resolveUnsavedFiles }]) =>
        resolveUnsavedFiles(fileBufferStore.dirtyFiles()))
      .then((files) => files !== null, () => false)
      .then(async (ok) => {
        await Promise.all([explorerPersistence.flush(), composerDraftStore.flushAll()]);
        window.birdsong.quitReady(requestId, ok);
      });
  }), []);
}
