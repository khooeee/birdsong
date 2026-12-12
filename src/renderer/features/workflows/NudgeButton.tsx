import { nudgeTarget } from "./nudgeTarget";
import type { WorkflowDraft } from "./useWorkflowDraft";

type Props = { draft: WorkflowDraft; id: string; groupId: string | null; way: "up" | "down" };

/** Moves the selected step one place, into or out of a group when that is the next place. */
export function NudgeButton({ draft, id, groupId, way }: Props) {
  const target = nudgeTarget(draft.steps, id, way === "up" ? -1 : 1);
  const label = !target || target.groupId === groupId ? `Move step ${way}`
    : target.groupId ? `Move into the group ${way === "up" ? "above" : "below"}` : "Move out of the group";
  return (
    <button type="button" className="btn" disabled={draft.disabled || !target} aria-label={label} data-tooltip={label}
      onClick={() => target && draft.move(id, target.groupId, target.beforeId)}>
      {way === "up" ? "↑" : "↓"}
    </button>
  );
}
