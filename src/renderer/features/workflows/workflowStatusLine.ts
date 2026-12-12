import type { WorkflowProgress } from "../../../shared/workflowProgress";

const statuses: Record<WorkflowProgress["status"], string | null> = {
  working: null,
  snoozed: null,
  waiting: "Step not finished",
  approval: "Waiting for approval",
  paused: "Paused",
};

/** Where a workflow is, e.g. "Step 2 of 4 · Fix findings · Round 2 of 5". */
export function workflowStatusLine({ step, steps, label, round, rounds, status }: WorkflowProgress): string {
  return [`Step ${step} of ${steps}`, label, round && rounds ? `Round ${round} of ${rounds}` : null, statuses[status]]
    .filter(Boolean).join(" · ");
}
