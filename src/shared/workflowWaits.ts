import { PULL_REQUEST_SNOOZE_LABELS } from "./pullRequestSnoozeLabels";
import type { WorkflowWaitStep } from "./workflow";

/** The workflow editor's snooze conditions and the outcomes each can produce. */
export const WORKFLOW_WAITS: Record<WorkflowWaitStep["until"], { label: string; outcomes: readonly string[] }> = {
  checks: { label: PULL_REQUEST_SNOOZE_LABELS.checks, outcomes: ["passed", "failed", "merged", "closed"] },
  approval: { label: PULL_REQUEST_SNOOZE_LABELS.approval, outcomes: ["approved", "merged", "closed"] },
  merge: { label: PULL_REQUEST_SNOOZE_LABELS.merge, outcomes: ["merged", "closed"] },
  commitStatus: { label: PULL_REQUEST_SNOOZE_LABELS.commitStatus, outcomes: ["passed", "failed", "closed"] },
  time: { label: "some time passes", outcomes: [] },
};
