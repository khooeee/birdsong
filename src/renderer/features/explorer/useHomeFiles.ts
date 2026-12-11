import { useEffect } from "react";
import { openInEditor } from "./openInEditor";

/** Open files from Finder or the `birdsong` command as tabs in Home's Files view, the last one shown. */
export function useHomeFiles(): void {
  useEffect(() => {
    let queue = Promise.resolve();
    const unsubscribe = window.birdsong.onHomeFiles(({ sessionId, paths }) => {
      queue = queue
        .then(async () => {
          for (const path of paths) await openInEditor(sessionId, path);
        })
        .catch((error: unknown) => console.error("[files] open in Home failed:", error));
    });
    // Files sent while Birdsong launched wait in main until this listener is up.
    void window.birdsong.homeFilesReady();
    return unsubscribe;
  }, []);
}
