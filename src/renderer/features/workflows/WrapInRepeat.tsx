import { useState } from "react";
import type { WorkflowActionStep } from "../../../shared/workflow";
import { workflowStepLabel } from "../../../shared/workflowStepLabel";
import { ModalSelect } from "../modals/ModalSelect";
import type { WorkflowDraft } from "./useWorkflowDraft";

/** Starting at the selected step, offer an uninterrupted range of actions. Groups never nest. */
export function WrapInRepeat({ draft, index }: { draft: WorkflowDraft; index: number }) {
  const [through, setThrough] = useState("");
  const candidates: WorkflowActionStep[] = [];
  for (const step of draft.steps.slice(index)) {
    if ("steps" in step) break;
    candidates.push(step);
  }
  const last = Math.max(0, candidates.findIndex(({ id }) => id === through));
  return (
    <details>
      <summary>Wrap in Repeat</summary>
      <div className="workflow-fields">
        <label>
          From this step through
          <ModalSelect value={candidates[last].id} disabled={draft.disabled} onChange={(event) => setThrough(event.target.value)}>
            {candidates.map((step, i) => (
              <option key={step.id} value={step.id}>
                {i === 0 ? "This step only" : `${i + 1} steps · ${workflowStepLabel(step)}`}
              </option>
            ))}
          </ModalSelect>
        </label>
        <button type="button" className="btn" disabled={draft.disabled}
          onClick={() => draft.wrap(index, candidates.slice(0, last + 1))}>
          Wrap {last + 1} {last === 0 ? "step" : "steps"}
        </button>
      </div>
    </details>
  );
}
