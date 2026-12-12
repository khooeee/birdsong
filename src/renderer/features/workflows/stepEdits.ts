import type { WorkflowActionStep, WorkflowGroupStep, WorkflowStep } from "../../../shared/workflow";

type Steps = readonly WorkflowStep[];

const isGroup = (step: WorkflowStep): step is WorkflowGroupStep => step.kind === "if" || step.kind === "repeat";

/** Replace a step, at the top level or in a group; null removes it. */
export function editStep(steps: Steps, id: string, edit: (step: WorkflowStep) => WorkflowStep | null): WorkflowStep[] {
  return steps.flatMap((step): WorkflowStep[] => {
    if (step.id === id) {
      const edited = edit(step);
      return edited ? [edited] : [];
    }
    if (!isGroup(step)) return [step];
    // A group's steps are only ever swapped for their own kind.
    return [{ ...step, steps: editStep(step.steps, id, edit) as WorkflowActionStep[] }];
  });
}

/** Add a step before `beforeId`, or last, at the top level or in the group `groupId`. Groups don't nest. */
export function addStep(steps: Steps, added: WorkflowStep, groupId: string | null, beforeId: string | null): WorkflowStep[] {
  const insert = <T extends WorkflowStep>(list: readonly T[], step: T): T[] => {
    const at = list.findIndex(({ id }) => id === beforeId);
    return list.toSpliced(at < 0 ? list.length : at, 0, step);
  };
  if (groupId === null) return insert(steps, added);
  return editStep(steps, groupId, (group) =>
    isGroup(group) && !isGroup(added) ? { ...group, steps: insert(group.steps, added) } : group);
}

/** Move a step to just before `beforeId`, or last, at the top level or in the group `groupId`. */
export function moveStep(steps: Steps, id: string, groupId: string | null, beforeId: string | null): WorkflowStep[] {
  const moving = steps.flatMap((step) => (isGroup(step) ? [step, ...step.steps] : [step])).find((step) => step.id === id);
  if (!moving || id === beforeId || (groupId !== null && isGroup(moving))) return [...steps];
  return addStep(editStep(steps, id, () => null), moving, groupId, beforeId);
}
