import { canNestGroup } from "../../../shared/canNestGroup";
import type { WorkflowGroupStep, WorkflowStep } from "../../../shared/workflow";

/** What a drop target needs to know of a step: its kind, and how many levels of groups it is, itself included. */
export type StepShape = { kind: WorkflowStep["kind"]; levels: number };

/** Whether a step of this shape can go in a list inside groups of `parents` kinds, outermost first. */
export function stepFits(parents: readonly WorkflowGroupStep["kind"][], { kind, levels }: StepShape): boolean {
  return (kind !== "if" && kind !== "repeat") || canNestGroup(parents, kind, levels);
}
