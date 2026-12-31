import { execFile } from "node:child_process";
import { totalmem } from "node:os";
import { promisify } from "node:util";
import type { LoadLevel, SystemLoad } from "../../shared/systemLoad";

const run = promisify(execFile);

/**
 * Activity Monitor's Memory Used. The level is macOS's own memory pressure: a Mac runs well with most of its memory in
 * use, and slows down once it has to compress and swap.
 */
export async function readMacMemory(): Promise<SystemLoad["memory"]> {
  const [pages, pressure] = await Promise.all([
    run("vm_stat", [], { timeout: 5000 }),
    run("sysctl", ["-n", "kern.memorystatus_vm_pressure_level"], { timeout: 5000 }),
  ]);
  const count = (pattern: RegExp) => {
    const match = pattern.exec(pages.stdout);
    if (!match) throw new Error(`vm_stat did not report ${pattern.source}`);
    return Number(match[1]);
  };
  const app = count(/Anonymous pages:\s+(\d+)/) - count(/Pages purgeable:\s+(\d+)/);
  const used = app + count(/Pages wired down:\s+(\d+)/) + count(/Pages occupied by compressor:\s+(\d+)/);
  const usedBytes = used * count(/page size of (\d+) bytes/);
  const totalBytes = totalmem();
  return { percent: Math.round((100 * usedBytes) / totalBytes), level: pressureLevel(pressure.stdout), usedBytes, totalBytes };
}

/** The kernel reports 1 for normal, 2 for warning and 4 for critical. */
function pressureLevel(value: string): LoadLevel {
  const pressure = Number(value);
  if (pressure >= 4) return "critical";
  return pressure >= 2 ? "high" : "normal";
}
