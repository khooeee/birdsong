import type { AgentKind } from "./agentKind";
import type { CronTarget } from "./cronTarget";

/** Editable fields stored in crons.json. */
export interface CronInput {
  /** Missing means "new". Home crons use Home's own chat, agent and folder, so they have no title, agent, cwd or pin. */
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
  /** The new session's title. Without one, lists and alerts name the cron by its prompt's first line. */
  title?: string;
}
