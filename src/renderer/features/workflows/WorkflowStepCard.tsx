import { useRef } from "react";
import type { WorkflowStep } from "../../../shared/workflow";
import { workflowOutcomes } from "../../../shared/workflowOutcomes";
import { newStepKinds } from "./newStepKinds";
import { OutcomeSelect } from "./OutcomeSelect";
import { PromptStepFields } from "./PromptStepFields";
import { RepeatStepFields } from "./RepeatStepFields";
import type { StepActions } from "./StepActions";
import { STEP_DRAG_TYPE, useStepDrop } from "./useStepDrop";
import { WaitStepFields } from "./WaitStepFields";
import { WorkflowStepList } from "./WorkflowStepList";

type Props = {
  step: WorkflowStep;
  groupId: string | null;
  previousId?: string;
  nextId?: string;
  afterNextId?: string;
  outcomesAbove: string[];
  actions: StepActions;
};

/** One step's fields. The handle drags it; the arrows move it within its list. */
export function WorkflowStepCard({ step, groupId, previousId, nextId, afterNextId, outcomesAbove, actions }: Props) {
  const card = useRef<HTMLDivElement>(null);
  const { side, dropProps } = useStepDrop((id, after) => actions.move(id, groupId, after ? nextId ?? null : step.id));
  const { disabled, change } = actions;
  const label = newStepKinds.find(({ kind }) => kind === step.kind)?.label ?? "Step";

  return (
    <div ref={card} className={`workflow-step${side ? ` drop-${side}` : ""}`} {...dropProps}>
      <div className="workflow-step-header">
        <span
          className="workflow-step-handle"
          data-tooltip="Drag to move"
          draggable={!disabled}
          onDragStart={(event) => {
            event.dataTransfer.effectAllowed = "move";
            event.dataTransfer.setData(STEP_DRAG_TYPE, step.id);
            if (card.current) event.dataTransfer.setDragImage(card.current, 12, 12);
          }}
        >
          ⠿
        </span>
        <strong>{label}</strong>
        <div className="workflow-step-buttons">
          <button type="button" className="btn" disabled={disabled || !previousId} aria-label={`Move ${label} up`}
            onClick={() => actions.move(step.id, groupId, previousId ?? null)}>↑</button>
          <button type="button" className="btn" disabled={disabled || !nextId} aria-label={`Move ${label} down`}
            onClick={() => actions.move(step.id, groupId, afterNextId ?? null)}>↓</button>
          <button type="button" className="btn" disabled={disabled} aria-label={`Remove ${label}`}
            onClick={() => actions.remove(step.id)}>×</button>
        </div>
      </div>
      {step.kind === "prompt" && <PromptStepFields step={step} disabled={disabled} onChange={change} />}
      {step.kind === "wait" && <WaitStepFields step={step} disabled={disabled} onChange={change} />}
      {step.kind === "if" && (
        <OutcomeSelect label="The last outcome is" value={step.outcome} options={outcomesAbove} disabled={disabled}
          hint="No step above has an outcome yet." onChange={(outcome) => change({ ...step, outcome })} />
      )}
      {step.kind === "repeat" && (
        <RepeatStepFields step={step} outcomes={workflowOutcomes(step.steps)} disabled={disabled} onChange={change} />
      )}
      {(step.kind === "if" || step.kind === "repeat") && (
        <WorkflowStepList steps={step.steps} groupId={step.id} actions={actions} />
      )}
    </div>
  );
}
