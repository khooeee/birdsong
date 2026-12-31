import { cpus } from "node:os";

export type CpuTimes = { busyMs: number; totalMs: number };

/** Time every core has spent since startup, added up. Two readings give the use between them. */
export function readCpuTimes(): CpuTimes {
  let busyMs = 0;
  let totalMs = 0;
  for (const { times } of cpus()) {
    const busy = times.user + times.nice + times.sys + times.irq;
    busyMs += busy;
    totalMs += busy + times.idle;
  }
  return { busyMs, totalMs };
}
