import * as fs from "node:fs";
import * as path from "node:path";
import { currentPlatform } from "../platform/currentPlatform";

/**
 * Calls `onChange` when `file` changes and `onWake` when the computer resumes, since timers stall during sleep.
 * Watches the file's folder, which survives editors that save by replacing the file and, unlike polling
 * stat, wakes nothing while the file is unchanged. Returns the stop.
 */
export function watchScheduleFile(file: string, onChange: () => void, onWake: () => void): () => void {
  const dir = path.dirname(file);
  const name = path.basename(file);
  fs.mkdirSync(dir, { recursive: true });
  const watcher = fs.watch(dir, (_event, changed) => {
    if (!changed || changed === name) onChange();
  });
  watcher.on("error", (error) => console.warn(`[crons] Stopped watching ${file}:`, error));
  const stopWaking = currentPlatform.get().onWake(onWake);
  return () => {
    watcher.close();
    stopWaking();
  };
}
