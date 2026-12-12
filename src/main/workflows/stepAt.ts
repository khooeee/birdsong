import type { WorkflowStep } from "../../shared/workflow";
import { stepsOnPath } from "./stepsOnPath";
import type { WorkflowPosition } from "./WorkflowPosition";

/** The step at a position: a prompt or wait, or the Repeat a run paused at. */
export function stepAt(steps: readonly WorkflowStep[], { path }: WorkflowPosition): WorkflowStep {
  const step = stepsOnPath(steps, path).at(-1);
  if (!step) throw new Error("The workflow has no such step.");
  return step;
}
