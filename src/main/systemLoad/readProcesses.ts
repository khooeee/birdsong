import { execFile } from "node:child_process";
import { readFile } from "node:fs/promises";
import { promisify } from "node:util";

const run = promisify(execFile);
/** Linux counts process time in hundredths of a second. */
const LINUX_TICK_MS = 10;

export type ProcessInfo = { parent: number; cpuMs: number; memoryBytes: number };

/** Every running process by pid, with the CPU time it has used since it started. */
export async function readProcesses(): Promise<Map<number, ProcessInfo>> {
  const { stdout } = await run("ps", ["-Ao", "pid=,ppid=,rss=,time="], {
    env: { ...process.env, LC_ALL: "C" }, maxBuffer: 16 * 1024 * 1024, timeout: 5000,
  });
  const processes = new Map<number, ProcessInfo>();
  for (const line of stdout.trim().split("\n")) {
    const [pid, parent, kilobytes, time] = line.trim().split(/\s+/);
    processes.set(Number(pid), { parent: Number(parent), cpuMs: psTimeMs(time!), memoryBytes: Number(kilobytes) * 1024 });
  }
  // `ps` on Linux rounds to whole seconds, too coarse for a reading every few seconds.
  if (process.platform === "linux") {
    await Promise.all([...processes].map(async ([pid, info]) => { info.cpuMs = await linuxCpuMs(pid); }));
  }
  return processes;
}

/** macOS prints minutes and seconds, such as `481:18.28`. */
function psTimeMs(time: string): number {
  return Math.round(time.split(":").reduce((total, part) => total * 60 + Number(part), 0) * 1000);
}

/** User plus system time from `/proc`; 0 once the process has ended. */
async function linuxCpuMs(pid: number): Promise<number> {
  const stat = await readFile(`/proc/${pid}/stat`, "utf8").catch(() => null);
  if (!stat) return 0;
  // The command name before the last `)` can hold spaces.
  const fields = stat.slice(stat.lastIndexOf(")") + 2).split(" ");
  return (Number(fields[11]) + Number(fields[12])) * LINUX_TICK_MS;
}
