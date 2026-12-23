import type { CronRunResult } from "../../../shared/cronRunResult";

/** A cron's latest Run now in Settings. */
export type CronRun = CronRunResult & { starting?: boolean };
