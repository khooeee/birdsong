import type { AgentKind } from "./agentKind";

/** Editable fields stored in crons.json. */
export interface CronInput {
  /** Missing or "new" starts a new session per run. Legacy "home" entries fail validation until edited. */
  target?: "new";
  /** Required for new-session crons. */
  agent?: AgentKind;
  /** The agent's own values for new sessions. Missing means its defaults at run time. */
  modelValue?: string;
  effortValue?: string;
  speedValue?: string;
  cron: string;
  /** Required for new-session crons. */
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
