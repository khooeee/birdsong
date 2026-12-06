import type { AgentKind } from "./agentKind";
import type { CronTarget } from "./cronTarget";

/** Editable fields stored in crons.json. */
export interface CronInput {
  /** Missing means "new". Home crons use Home's own agent and folder, so they have no agent, cwd or pin. */
  target?: CronTarget;
  /** Required unless `target` is "home". */
  agent?: AgentKind;
  cron: string;
  /** Required unless `target` is "home". */
  cwd?: string;
  enabled?: boolean;
  /** Pin each run's new session. Missing means false. */
  pin?: boolean;
  prompt: string;
  title?: string;
}
