import type { WorkflowStep } from "../../shared/workflow";

/** The steps from the top level down to `path`, each holding the next. Throws when one is missing. */
export function stepsOnPath(steps: readonly WorkflowStep[], path: readonly number[]): WorkflowStep[] {
  let list = steps;
  return path.map((index) => {
    const step = list[index];
    if (!step) throw new Error("The workflow has no such step.");
    list = "steps" in step ? step.steps : [];
    return step;
  });
}
