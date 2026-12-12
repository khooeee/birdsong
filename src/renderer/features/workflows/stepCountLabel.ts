import type { Workflow } from "../../../shared/workflow";

/** "3 steps", counting the prompts and waits inside If and Repeat groups. */
export function stepCountLabel(workflow: Workflow): string {
  const count = workflow.steps.reduce((total, step) => total + ("steps" in step ? step.steps.length : 1), 0);
  return count === 1 ? "1 step" : `${count} steps`;
}
