import { readFile } from "node:fs/promises";
import type { SystemLoad } from "../../shared/systemLoad";
import { percentLevel } from "./percentLevel";

/** What `free` calls used: everything the kernel couldn't hand to a new app. */
export async function readLinuxMemory(): Promise<SystemLoad["memory"]> {
  const text = await readFile("/proc/meminfo", "utf8");
  const bytes = (name: string) => {
    const match = new RegExp(`^${name}:\\s+(\\d+) kB`, "m").exec(text);
    if (!match) throw new Error(`/proc/meminfo did not report ${name}`);
    return Number(match[1]) * 1024;
  };
  const totalBytes = bytes("MemTotal");
  const usedBytes = totalBytes - bytes("MemAvailable");
  const percent = Math.round((100 * usedBytes) / totalBytes);
  return { percent, level: percentLevel(percent), usedBytes, totalBytes };
}
