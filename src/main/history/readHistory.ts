import * as path from "node:path";
import { Worker } from "node:worker_threads";
import { imagesDir, searchIndexPath, sessionsDir } from "../storage/userDataPaths";
import type { HistoryScan, HistoryScanRequest } from "./HistoryScan";

/** Scan the history on disk in a worker thread. */
export function readHistory(withImages: boolean): Promise<HistoryScan> {
  const workerData: HistoryScanRequest = {
    sessionsDir: sessionsDir(), imagesDir: imagesDir(), indexPath: searchIndexPath(), withImages,
  };
  return new Promise((resolve, reject) => {
    // Bundled beside the main process by forge.config.ts.
    const worker = new Worker(path.join(__dirname, "historyWorker.cjs"), { workerData });
    worker.once("message", resolve);
    worker.once("error", reject);
    worker.once("exit", () => reject(new Error("The history scan stopped early.")));
  });
}
