import { parentPort, workerData } from "node:worker_threads";
import type { HistoryScanRequest } from "./HistoryScan";
import { scanHistory } from "./scanHistory";

/** Entry point of the history worker, bundled on its own by `forge.config.ts`: scans once off the main thread, then exits. */
parentPort?.postMessage(scanHistory(workerData as HistoryScanRequest));
