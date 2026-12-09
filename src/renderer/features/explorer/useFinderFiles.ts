import { useEffect } from "react";
import { openInEditor } from "./openInEditor";

/** Open files from Finder as tabs in Home's Files view, the last one shown. */
export function useFinderFiles(): void {
  useEffect(() => {
    let queue = Promise.resolve();
    const unsubscribe = window.birdsong.onFinderFiles(({ sessionId, paths }) => {
      queue = queue
        .then(async () => {
          for (const path of paths) await openInEditor(sessionId, path);
        })
        .catch((error: unknown) => console.error("[finder] open failed:", error));
    });
    // Files sent while Birdsong launched wait in main until this listener is up.
    void window.birdsong.finderReady();
    return unsubscribe;
  }, []);
}
