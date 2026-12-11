import type { Workflow, WorkflowStep } from "../../../shared/workflow";
import { workflowStepLabel } from "../../../shared/workflowStepLabel";

/** A workflow's steps in one line. */
export function workflowSummary({ steps }: Workflow): string {
  return steps.map(describe).join(" → ");
}

function describe(step: WorkflowStep): string {
  if (step.kind === "if") return `If ${step.outcome}: (${step.steps.map(describe).join(" → ")})`;
  if (step.kind === "repeat") return `Repeat until ${step.until}: (${step.steps.map(describe).join(" → ")})`;
  return workflowStepLabel(step);
}
