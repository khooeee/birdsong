import { isRecord } from "../../shared/isRecord";
import { ifOutcomeChoices } from "../../shared/ifOutcomeChoices";
import type { Workflow, WorkflowStep } from "../../shared/workflow";
import { workflowOutcomes } from "../../shared/workflowOutcomes";
import { parseWorkflowStep } from "./parseWorkflowStep";
import { stepAt } from "./stepAt";

/** Validate one workflow, as saved or sent by the editor. Throws naming the step that is wrong. */
export function parseWorkflow(value: unknown): Workflow {
  if (!isRecord(value)) throw new Error("expected an object");
  const name = typeof value.name === "string" ? value.name.trim() : "";
  if (!name) throw new Error("name is required");
  try {
    const steps = parseSteps(value.steps, parseWorkflowStep);
    steps.forEach((_, index) => within(index, () => checkMatches(steps, [index])));
    return { name, steps };
  } catch (error) {
    throw new Error(`"${name}" ${error instanceof Error ? error.message : String(error)}`);
  }
}

function parseSteps<T>(value: unknown, parse: (step: unknown) => T): T[] {
  if (!Array.isArray(value) || !value.length) throw new Error("needs at least one step");
  return value.map((step, index) => within(index, () => parse(step)));
}

function within<T>(index: number, run: () => T): T {
  try {
    return run();
  } catch (error) {
    throw new Error(`step ${index + 1}: ${error instanceof Error ? error.message : String(error)}`);
  }
}

/** A group that matches an outcome nothing gives would be skipped, or repeat, for no visible reason. */
function checkMatches(steps: readonly WorkflowStep[], path: number[]): void {
  const step = stepAt(steps, { path });
  if (step.kind === "if") {
    const missing = path.length > 1 ? "no step above it or in its Repeat ends as" : "no step above it ends as";
    requireOutcomes(step.outcomes, ifOutcomeChoices(steps, path), missing);
  }
  if (step.kind === "repeat") requireOutcomes(step.until, workflowOutcomes(step.steps), "no step in the Repeat ends as");
  if ("steps" in step) step.steps.forEach((_, index) => checkMatches(steps, [...path, index]));
}

function requireOutcomes(wanted: readonly string[], available: readonly string[], missing: string): void {
  const unknown = wanted.find((outcome) => !available.includes(outcome));
  if (unknown !== undefined) throw new Error(`${missing} "${unknown}"`);
}
