import type { WorkflowStep } from "../../../shared/workflow";
import { findStep } from "./findStep";
import { listParents } from "./listParents";
import { stepFits } from "./stepFits";
import { stepShape } from "./stepShape";

type Steps = readonly WorkflowStep[];

/** Replace a step, wherever it is, with the steps `edit` returns; none removes it. */
export function editStep(steps: Steps, id: string, edit: (step: WorkflowStep) => WorkflowStep[]): WorkflowStep[] {
  return steps.flatMap((step): WorkflowStep[] => {
    if (step.id === id) return edit(step);
    if (!("steps" in step)) return [step];
    return [{ ...step, steps: editStep(step.steps, id, edit) }];
  });
}

/** Add a step before `beforeId`, or last, at the top level or in the group `groupId`, when it can go there. */
export function addStep(steps: Steps, added: WorkflowStep, groupId: string | null, beforeId: string | null): WorkflowStep[] {
  const insert = (list: Steps) => {
    const at = list.findIndex(({ id }) => id === beforeId);
    return list.toSpliced(at < 0 ? list.length : at, 0, added);
  };
  if (!fits(steps, added, groupId)) return [...steps];
  if (groupId === null) return insert(steps);
  return editStep(steps, groupId, (group) => ["steps" in group ? { ...group, steps: insert(group.steps) } : group]);
}

/** Move a step to just before `beforeId`, or last, at the top level or in the group `groupId`, when it can go there. */
export function moveStep(steps: Steps, id: string, groupId: string | null, beforeId: string | null): WorkflowStep[] {
  const moving = findStep(steps, id)?.step;
  // A group can't go inside itself.
  const inside = groupId !== null && moving && findStep([moving], groupId);
  if (!moving || id === beforeId || inside || !fits(steps, moving, groupId)) return [...steps];
  return addStep(editStep(steps, id, () => []), moving, groupId, beforeId);
}

function fits(steps: Steps, step: WorkflowStep, groupId: string | null): boolean {
  const parents = listParents(steps, groupId);
  return !!parents && stepFits(parents, stepShape(step));
}
