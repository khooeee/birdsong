import type { WorkflowGroupStep, WorkflowStep } from "../../../shared/workflow";
import { findStep } from "./findStep";

/** The kinds of the groups around the steps in group `groupId`, outermost first: none at the top level. */
export function listParents(steps: readonly WorkflowStep[], groupId: string | null): WorkflowGroupStep["kind"][] | undefined {
  if (groupId === null) return [];
  const found = findStep(steps, groupId);
  const group = found?.step;
  if (!found || !group || !("steps" in group)) return undefined;
  return [...found.parents, group].map(({ kind }) => kind);
}
