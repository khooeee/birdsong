import { setTimeout as sleep } from "node:timers/promises";
import type { SystemLoad } from "../../shared/systemLoad";
import { clampPercent } from "../../shared/clampPercent";
import type { SessionState } from "../sessions/SessionState";
import { percentLevel } from "./percentLevel";
import { readCpuTimes, type CpuTimes } from "./readCpuTimes";
import { readMemory } from "./readMemory";
import { readProcesses, type ProcessInfo } from "./readProcesses";
import { sessionProcesses } from "./sessionProcesses";
import { systemLoadRows } from "./systemLoadRows";

/** Windows and phones that ask within this long share one reading. */
const SHARED_MS = 2_000;
/** An older reading, such as from before sleep, no longer says what is busy now. */
const STALE_MS = 10_000;
/** CPU use is measured between two readings; how long to wait for the second when there is no recent first. */
const FIRST_GAP_MS = 1_000;

type Reading = { at: number; cpu: CpuTimes; processes: Map<number, ProcessInfo> };

/** This computer's CPU and memory use, and which sessions it goes to. Costs nothing while nobody asks. */
export class SystemLoadMonitor {
  private last: Reading | null = null;
  private load: SystemLoad | null = null;
  private measuring: Promise<SystemLoad> | null = null;

  constructor(private readonly state: SessionState) {}

  read(): Promise<SystemLoad> {
    if (this.load && this.last && Date.now() - this.last.at < SHARED_MS) return Promise.resolve(this.load);
    this.measuring ??= this.measure().finally(() => { this.measuring = null; });
    return this.measuring;
  }

  private async measure(): Promise<SystemLoad> {
    let before = this.last;
    if (!before || Date.now() - before.at > STALE_MS) {
      before = await takeReading();
      await sleep(FIRST_GAP_MS, undefined, { ref: false });
    }
    const [after, memory] = await Promise.all([takeReading(), readMemory()]);
    const totalMs = Math.max(1, after.cpu.totalMs - before.cpu.totalMs);
    const cpuPercent = Math.round(clampPercent((100 * (after.cpu.busyMs - before.cpu.busyMs)) / totalMs));
    this.last = after;
    this.load = {
      cpu: { percent: cpuPercent, level: percentLevel(cpuPercent) },
      memory,
      rows: systemLoadRows({
        before: before.processes,
        after: after.processes,
        totalMs,
        cpuPercent,
        memory,
        sessions: sessionProcesses(this.state),
        birdsongPid: process.pid,
      }),
    };
    return this.load;
  }
}

async function takeReading(): Promise<Reading> {
  const processes = await readProcesses();
  return { at: Date.now(), cpu: readCpuTimes(), processes };
}
