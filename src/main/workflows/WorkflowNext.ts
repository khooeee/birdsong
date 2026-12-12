import type { WorkflowPosition } from "./WorkflowPosition";

/** Where a run goes next: a step to run, or a Repeat to pause at because it ran out of rounds or a round ran nothing. */
export interface WorkflowNext {
  at: WorkflowPosition;
  pause?: "out of rounds" | "nothing ran";
}
