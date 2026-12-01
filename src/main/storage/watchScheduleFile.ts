import * as fs from "node:fs";
import { powerMonitor } from "electron";

/**
 * Calls `onChange` when `file` changes and `onWake` when the computer resumes, since timers stall during sleep.
 * Polls stat, which survives editors that save by replacing the file. Returns the stop.
 */
export function watchScheduleFile(file: string, onChange: () => void, onWake: () => void): () => void {
  const onStat = (curr: fs.Stats, prev: fs.Stats): void => {
    if (curr.mtimeMs !== prev.mtimeMs) onChange();
  };
  fs.watchFile(file, { interval: 1000 }, onStat);
  powerMonitor.on("resume", onWake);
  return () => {
    fs.unwatchFile(file, onStat);
    powerMonitor.off("resume", onWake);
  };
}
