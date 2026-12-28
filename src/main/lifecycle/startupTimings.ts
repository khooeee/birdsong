import { writeFileSync } from "node:fs";
import path from "node:path";
import { currentPlatform } from "../platform/currentPlatform";
import { isStartupMark, type StartupMark } from "../../shared/startupMark";

type StartupEntry = { mark: StartupMark; ms: number };

const startedAt = performance.timeOrigin;
const marks: StartupEntry[] = [];
let launch: "dev" | "packaged" = "packaged";

function writeStartupTimings(): void {
  try {
    const file = path.join(currentPlatform.get().dataDir, "startup-timings.json");
    writeFileSync(file, `${JSON.stringify({ launch, pid: process.pid, startedAt, marks }, null, 2)}\n`);
  } catch {
    // A failed timing write must not block launch.
  }
}

/** First-only launch marks, written to userData `startup-timings.json`. */
export const startupTimings = {
  setLaunch(dev: boolean): void {
    launch = dev ? "dev" : "packaged";
  },

  mark(mark: unknown, at = Date.now()): void {
    if (!isStartupMark(mark) || marks.some((entry) => entry.mark === mark)) return;
    marks.push({ mark, ms: Math.max(0, Math.round(at - startedAt)) });
    writeStartupTimings();
  },
};
