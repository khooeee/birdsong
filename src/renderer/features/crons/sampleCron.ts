import type { CronInput } from "../../../shared/cronInput";

/** "Birdsong efficiency audit": every Tuesday at 9:00, a pinned Claude session in ~/beaver reviews the past week. */
export const sampleCron: CronInput = {
  title: "Birdsong efficiency audit",
  agent: "claude",
  cwd: "~/beaver",
  cron: "0 9 * * 2",
  enabled: true,
  pin: true,
  prompt: "Can you look at all sessions over the past week, analyze them and tell me about any inefficiencies that can be improved upon.",
};
