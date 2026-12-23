/** Where a cron run landed. Both are set when its session opened but couldn't start. */
export interface CronRunResult {
  sessionId?: string;
  error?: string;
}
