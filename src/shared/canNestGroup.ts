import type { WorkflowGroupStep } from "./workflow";

/** How many groups deep a step can sit. */
const MAX_LEVELS = 2;

/**
 * Whether a group of `kind` can go inside groups of `parents` kinds, outermost first. `levels` counts the groups it is,
 * itself included. An If can hold a Repeat and a Repeat an If, never one of its own kind, and an inner group holds only
 * prompts and snoozes.
 */
export function canNestGroup(
  parents: readonly WorkflowGroupStep["kind"][], kind: WorkflowGroupStep["kind"], levels = 1,
): boolean {
  return parents.length + levels <= MAX_LEVELS && parents.at(-1) !== kind;
}
