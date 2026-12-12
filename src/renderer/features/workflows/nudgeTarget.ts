import type { WorkflowStep } from "../../../shared/workflow";

/**
 * Where the ↑ or ↓ button moves a step, or null at either end.
 * Actions step into a neighboring group, and out past the ends of their own. Groups only swap places.
 */
export function nudgeTarget(steps: readonly WorkflowStep[], id: string, by: -1 | 1) {
  const top = steps.findIndex((step) => step.id === id);
  if (top >= 0) {
    const neighbor = steps[top + by];
    if (!neighbor) return null;
    if ("steps" in neighbor && !("steps" in steps[top])) {
      return { groupId: neighbor.id, beforeId: by < 0 ? null : neighbor.steps[0]?.id ?? null };
    }
    return { groupId: null, beforeId: by < 0 ? neighbor.id : steps[top + 2]?.id ?? null };
  }
  for (const [index, group] of steps.entries()) {
    if (!("steps" in group)) continue;
    const inner = group.steps.findIndex((step) => step.id === id);
    if (inner < 0) continue;
    const neighbor = group.steps[inner + by];
    if (neighbor) return { groupId: group.id, beforeId: by < 0 ? neighbor.id : group.steps[inner + 2]?.id ?? null };
    return { groupId: null, beforeId: by < 0 ? group.id : steps[index + 1]?.id ?? null };
  }
  return null;
}
