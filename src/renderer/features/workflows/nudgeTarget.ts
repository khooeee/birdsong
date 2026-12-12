import type { WorkflowStep } from "../../../shared/workflow";
import { findStep } from "./findStep";
import { stepFits } from "./stepFits";
import { stepShape } from "./stepShape";

type Target = { groupId: string | null; beforeId: string | null; way: "past" | "into" | "out" };

/**
 * Where the ↑ or ↓ button moves a step, or null at either end. A step goes into a neighboring group when it can go
 * there, past any other neighbor, and out past the ends of its own group.
 */
export function nudgeTarget(steps: readonly WorkflowStep[], id: string, by: -1 | 1): Target | null {
  const found = findStep(steps, id);
  if (!found) return null;
  const { step, index, parents, groupId } = found;
  const list = parents.at(-1)?.steps ?? steps;
  const neighbor = list[index + by];
  if (neighbor && "steps" in neighbor && stepFits([...parents, neighbor].map(({ kind }) => kind), stepShape(step))) {
    return { groupId: neighbor.id, beforeId: by < 0 ? null : neighbor.steps[0]?.id ?? null, way: "into" };
  }
  if (neighbor) return { groupId, beforeId: by < 0 ? neighbor.id : list[index + 2]?.id ?? null, way: "past" };
  const group = parents.at(-1);
  if (!group) return null;
  const outer = parents.at(-2);
  const around = outer?.steps ?? steps;
  const at = around.findIndex((other) => other.id === group.id);
  return { groupId: outer?.id ?? null, beforeId: by < 0 ? group.id : around[at + 1]?.id ?? null, way: "out" };
}
