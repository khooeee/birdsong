import type { WorkflowStep } from "../../../shared/workflow";
import { ifOutcomeChoices } from "../../../shared/ifOutcomeChoices";
import { workflowOutcomes } from "../../../shared/workflowOutcomes";

/** The inspector only mounts one step. Check the entire draft, including collapsed groups. */
export function workflowStepErrors(steps: readonly WorkflowStep[], submitted: boolean) {
  const errors = new Map<string, string>();

  function check(step: WorkflowStep, path: number[]) {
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
        step.steps.forEach((child, index) => check(child, [...path, index]));
        const repeat = step.kind === "repeat";
        const matches = repeat ? step.until : step.outcomes;
        const available = repeat ? workflowOutcomes(step.steps) : ifOutcomeChoices(steps, path);
        const unknown = matches.find((outcome) => !available.includes(outcome));
        const where = repeat ? "in this loop" : path.length > 1 ? "above or in its loop" : "above";
        if (submitted && !step.steps.length) {
          errors.set(step.id, "Add a step to this group.");
        } else if (repeat && (!Number.isInteger(step.max) || step.max < 1 || step.max > 50)) {
          errors.set(step.id, "Choose a limit of 1 to 50 rounds.");
        } else if (unknown !== undefined) {
          errors.set(step.id, `No step ${where} produces “${unknown}”.`);
        } else if (submitted && !matches.length) {
          errors.set(step.id, repeat ? "Choose an outcome to end the loop." : "Choose an outcome to match.");
        }
        break;
      }
    }
  }

  steps.forEach((step, index) => check(step, [index]));
  return errors;
}
