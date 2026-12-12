/** Where a run is: a top-level step, and inside a group the step and (for Repeat) the round, from 1. */
export interface WorkflowPosition {
  step: number;
  inner?: number;
  round?: number;
}
