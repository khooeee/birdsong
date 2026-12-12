import type { Workflow, WorkflowStep } from "../../../shared/workflow";

/** "3 steps", counting the prompts and waits inside If and Repeat groups. */
export function stepCountLabel(workflow: Workflow): string {
  const count = (steps: readonly WorkflowStep[]): number =>
    steps.reduce((total, step) => total + ("steps" in step ? count(step.steps) : 1), 0);
  const total = count(workflow.steps);
  return total === 1 ? "1 step" : `${total} steps`;
}
