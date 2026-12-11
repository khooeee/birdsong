import type { WorkflowStep } from "../../../shared/workflow";

/** What the workflow form lets its steps do. */
export interface StepActions {
  disabled: boolean;
  change: (step: WorkflowStep) => void;
  remove: (id: string) => void;
  /** Add a blank step at the end of the workflow, or of a group. */
  add: (kind: WorkflowStep["kind"], groupId: string | null) => void;
  /** Move a step before another, or last, in the workflow or a group. */
  move: (id: string, groupId: string | null, beforeId: string | null) => void;
}
