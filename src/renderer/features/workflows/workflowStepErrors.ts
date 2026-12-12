import type { WorkflowStep } from "../../../shared/workflow";
import { workflowOutcomes } from "../../../shared/workflowOutcomes";

/** The inspector only mounts one step. Check the entire draft, including collapsed groups. */
export function workflowStepErrors(steps: readonly WorkflowStep[], submitted: boolean) {
  const errors = new Map<string, string>();
  const above = new Set<string>();

  function check(step: WorkflowStep) {
    switch (step.kind) {
      case "prompt":
        if (submitted && !step.prompt.trim()) errors.set(step.id, "Enter a prompt.");
        break;
      case "wait":
        if (step.until === "time" && (!step.minutes || step.minutes < 1 || !Number.isInteger(step.minutes))) {
          errors.set(step.id, "Enter a whole number of minutes, at least 1.");
        }
        break;
      case "if":
      case "repeat": {
        for (const child of step.steps) check(child);
        const repeat = step.kind === "repeat";
        const matches = repeat ? step.until : step.outcomes;
        const available = repeat ? new Set(workflowOutcomes(step.steps)) : above;
        const unknown = matches.find((outcome) => !available.has(outcome));
        if (submitted && !step.steps.length) {
          errors.set(step.id, "Add a prompt or snooze to this group.");
        } else if (repeat && (!Number.isInteger(step.max) || step.max < 1 || step.max > 50)) {
          errors.set(step.id, "Choose a limit of 1 to 50 rounds.");
        } else if (unknown !== undefined) {
          errors.set(step.id, `No step ${repeat ? "in this loop" : "above"} produces “${unknown}”.`);
        } else if (submitted && !matches.length) {
          errors.set(step.id, repeat ? "Choose an outcome to end the loop." : "Choose an outcome to match.");
        }
        break;
      }
    }
  }

  for (const step of steps) {
    check(step);
    for (const outcome of workflowOutcomes([step])) above.add(outcome);
  }
  return errors;
}
