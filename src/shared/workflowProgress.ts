/** A step a workflow run has ended. */
export interface WorkflowDone {
  label: string;
  /** What it ended as; absent when it declared no outcomes. */
  outcome?: string;
  /** Which round of a Repeat it was in, from 1. */
  round?: number;
  skipped?: boolean;
}

/** A session's running workflow, as the bar above the composer shows it. */
export interface WorkflowProgress {
  name: string;
  /** The top-level step it is on, from 1, out of `steps`. */
  step: number;
  steps: number;
  /** What the current step does. */
  label: string;
  /** The round of the Repeat it is in, from 1, out of `rounds`. */
  round?: number;
  rounds?: number;
  /** `waiting` is an agent that stopped without ending the step; `paused` needs Retry, Skip or Stop. */
  status: "working" | "snoozed" | "waiting" | "paused" | "approval";
  /** Identifies this attempt and status for remote controls. Absent while the step starts. */
  actionId?: string;
  /** This step can only advance after approval. */
  requiresApproval?: boolean;
  /** Why it is paused. */
  error?: string;
  /** The session doing the step, when it isn't the workflow's own. */
  sessionId?: string;
  done: WorkflowDone[];
}
