import type { WorkflowStep } from "../../../shared/workflow";
import type { StepShape } from "./stepFits";

/** A step's kind and how many levels of groups it is: 0 for a prompt or snooze. */
export function stepShape(step: WorkflowStep): StepShape {
  const levels = (inner: WorkflowStep): number => ("steps" in inner ? 1 + Math.max(0, ...inner.steps.map(levels)) : 0);
  return { kind: step.kind, levels: levels(step) };
}
