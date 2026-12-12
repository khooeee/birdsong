import type { WorkflowWaitStep } from "./workflow";

/** What each kind of wait is called, and what it can end as. */
export const WORKFLOW_WAITS: Record<WorkflowWaitStep["until"], { label: string; outcomes: readonly string[] }> = {
  checks: { label: "Pull request checks finish", outcomes: ["passed", "failed", "merged", "closed"] },
  approval: { label: "Pull request is approved", outcomes: ["approved", "merged", "closed"] },
  merge: { label: "Pull request merges or closes", outcomes: ["merged", "closed"] },
  commitStatus: { label: "Merge commit status changes", outcomes: ["passed", "failed", "closed"] },
  time: { label: "Some time passes", outcomes: [] },
};
