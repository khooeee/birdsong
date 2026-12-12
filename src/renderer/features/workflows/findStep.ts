import type { WorkflowGroupStep, WorkflowStep } from "../../../shared/workflow";

type Found = {
  step: WorkflowStep;
  /** Its place in its own list. */
  index: number;
  /** The index of each step on the way down to it. */
  path: number[];
  /** The groups around it, outermost first. */
  parents: WorkflowGroupStep[];
  /** The group it is directly in, or null at the top level. */
  groupId: string | null;
};

/** A step in the draft by id, at any depth. */
export function findStep(
  steps: readonly WorkflowStep[], id: string, parents: WorkflowGroupStep[] = [], path: number[] = [],
): Found | undefined {
  for (const [index, step] of steps.entries()) {
    if (step.id === id) return { step, index, path: [...path, index], parents, groupId: parents.at(-1)?.id ?? null };
    if (!("steps" in step)) continue;
    const found = findStep(step.steps, id, [...parents, step], [...path, index]);
    if (found) return found;
  }
  return undefined;
}
