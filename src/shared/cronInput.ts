import type { AgentKind } from "./agentKind";

/** Editable fields stored in crons.json. */
export interface CronInput {
  agent: AgentKind;
  cron: string;
  cwd: string;
  enabled?: boolean;
  /** Pin each run's new session. Missing means false. */
  pin?: boolean;
  prompt: string;
  title?: string;
}
