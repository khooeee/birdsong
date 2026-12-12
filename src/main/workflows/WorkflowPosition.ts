/** Where a run is: the index of each step on the way down to it, and the round of the Repeat it is in or at, from 1. */
export interface WorkflowPosition {
  path: number[];
  round?: number;
}
