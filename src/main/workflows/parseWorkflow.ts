import { isRecord } from "../../shared/isRecord";
import type { Workflow, WorkflowStep } from "../../shared/workflow";
import { workflowOutcomes } from "../../shared/workflowOutcomes";
import { parseWorkflowStep } from "./parseWorkflowStep";

/** Validate one workflow, as saved or sent by the editor. Throws naming the step that is wrong. */
export function parseWorkflow(value: unknown): Workflow {
  if (!isRecord(value)) throw new Error("expected an object");
  const name = typeof value.name === "string" ? value.name.trim() : "";
  if (!name) throw new Error("name is required");
  try {
    const steps = parseSteps(value.steps, parseWorkflowStep);
    steps.forEach((step, index) => within(index, () => checkMatches(step, steps.slice(0, index))));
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
function checkMatches(step: WorkflowStep, before: readonly WorkflowStep[]): void {
  if (step.kind === "if" && !workflowOutcomes(before).includes(step.outcome)) {
    throw new Error(`no step above it ends as "${step.outcome}"`);
  }
  if (step.kind === "repeat" && !workflowOutcomes(step.steps).includes(step.until)) {
    throw new Error(`no step in the Repeat ends as "${step.until}"`);
  }
}
