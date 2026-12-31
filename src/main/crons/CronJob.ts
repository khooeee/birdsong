import type { AgentKind } from "../../shared/agentKind";
import type { CronSchedule } from "../../shared/cronSchedule";

/** One validated entry from crons.json. */
export type CronJob = {
  /** 5-field cron in local time: minute hour day-of-month month day-of-week. */
  cron: string;
  schedule: CronSchedule;
  /** Missing in crons.json means false. */
  enabled: boolean;
  prompt: string;
  /** New-session title; Home crons have none. YYYY-MM-DD, HH:MM and H:MM become the run's local date/time. */
  title?: string;
} & (
  | {
    /** Each run starts a new session. */
    target: "new";
    /** When set, the prompt is workflow input and may be empty. */
    workflow?: string;
    agent: AgentKind;
    /** Checked against the agent's choices when a run starts. Missing means its defaults. */
    modelValue?: string;
    effortValue?: string;
    /** Ignored when the model no longer offers it. */
    speedValue?: string;
    /** Absolute, with a leading `~` expanded. */
    cwd: string;
    /** Pin each run's new session. Missing in crons.json means false. */
    pin: boolean;
  }
  | {
    /** Each run sends its prompt to the Home chat, in Home's agent and folder. */
    target: "home";
    workflow?: never;
  }
);
