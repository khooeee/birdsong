/** How close a computer is to slowing down: every app shows `high` and `critical` differently. */
export type LoadLevel = "normal" | "high" | "critical";

/** One line of the breakdown. A session's covers its agent and everything the agent started. */
export interface SystemLoadRow {
  kind: "session" | "birdsong" | "other";
  /** Only for `session`. */
  sessionId?: string;
  title: string;
  /** Share of the whole computer, so one busy core of ten is 10. */
  cpuPercent: number;
  memoryBytes: number;
}

/** A computer's CPU and memory use over the last few seconds. All numbers are whole. */
export interface SystemLoad {
  cpu: { percent: number; level: LoadLevel };
  memory: { percent: number; level: LoadLevel; usedBytes: number; totalBytes: number };
  /** Sessions with a running agent, busiest first, then Birdsong itself and everything else. */
  rows: SystemLoadRow[];
}
