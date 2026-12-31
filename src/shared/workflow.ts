import type { AgentKind } from "./agentKind";
import type { SnoozeType } from "./snoozeTypes";

/** Sends a prompt; the agent ends the step by calling `finish_step`. */
export interface WorkflowPromptStep {
  id: string;
  kind: "prompt";
  /** `{{input}}` is what the run started with, and `{{previous}}` the last step's result. */
  prompt: string;
  /** Run in a new session of this agent; absent runs in the workflow's own session. */
  agent?: AgentKind;
  /** Pin the new session in the rail. Defaults to true. */
  pin?: boolean;
  /** Optional ACP choices for a new session. Omit any to use the agent's default. */
  modelValue?: string;
  effortValue?: string;
  speedValue?: string;
  /** What the agent may say the step ended as, for If and Repeat steps to match. */
  outcomes?: string[];
  /** Birdsong asks the user to approve the result before advancing. */
  needsOk?: boolean;
}

/** Snoozes the workflow's session, until a time or for its pull request. */
export interface WorkflowWaitStep {
  id: string;
  kind: "wait";
  /** Only snooze types with workflow outcomes. */
  until: Exclude<SnoozeType, { workflow: null }>["key"];
  /** How long a `time` wait lasts. */
  minutes?: number;
}

/** A step that does something, at the top level or inside a group. */
export type WorkflowActionStep = WorkflowPromptStep | WorkflowWaitStep;

/** Runs its steps only when the last outcome is any of `outcomes`. What groups may hold is `canNestGroup`. */
interface WorkflowIfStep {
  id: string;
  kind: "if";
  outcomes: string[];
  steps: WorkflowStep[];
}

/** Runs its steps over and over, until one ends as any of `until`. After `max` rounds without it, the run pauses. */
export interface WorkflowRepeatStep {
  id: string;
  kind: "repeat";
  until: string[];
  max: number;
  steps: WorkflowStep[];
}

export type WorkflowGroupStep = WorkflowIfStep | WorkflowRepeatStep;
export type WorkflowStep = WorkflowActionStep | WorkflowGroupStep;

/** A saved list of steps that Birdsong runs in order. */
export interface Workflow {
  /** Unique, ignoring case. */
  name: string;
  steps: WorkflowStep[];
}
