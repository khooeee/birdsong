import type { AgentKind } from "./agentKind";
import type { CronTarget } from "./cronTarget";

/** Editable fields stored in crons.json. */
export interface CronInput {
  /** Missing means "new". Home crons send a prompt to Home's own chat. */
  target?: CronTarget;
  /** Required unless `target` is "home". */
  agent?: AgentKind;
  /** The agent's own values for new sessions. Missing means its defaults at run time. */
  modelValue?: string;
  effortValue?: string;
  speedValue?: string;
  cron: string;
  /** Required unless `target` is "home". */
  cwd?: string;
  enabled?: boolean;
  /** Pin each run's new session. Missing means false. */
  pin?: boolean;
  /** Required for plain prompts. Optional input for a workflow. */
  prompt?: string;
  /** Saved workflow name, for new sessions only. */
  workflow?: string;
  /** The new session's title. Defaults to the workflow name for workflow runs. */
  title?: string;
}
