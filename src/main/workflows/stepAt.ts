import type { WorkflowActionStep, WorkflowStep } from "../../shared/workflow";
import type { WorkflowPosition } from "./WorkflowPosition";

/** The prompt or wait at a position. */
export function stepAt(steps: readonly WorkflowStep[], { step, inner = 0 }: WorkflowPosition): WorkflowActionStep {
  const found = steps[step];
  const action = found && "steps" in found ? found.steps[inner] : found;
  if (!action) throw new Error("The workflow has no such step.");
  return action;
}
