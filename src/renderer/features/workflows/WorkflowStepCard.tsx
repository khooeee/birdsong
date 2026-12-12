import { useRef } from "react";
import { AGENT_LABELS } from "../../../shared/agentLabels";
import type { WorkflowGroupStep, WorkflowStep } from "../../../shared/workflow";
import { workflowStepLabel } from "../../../shared/workflowStepLabel";
import { ChevronIcon } from "../explorer/ChevronIcon";
import { stepDrag } from "./stepDrag";
import { stepFits, type StepShape } from "./stepFits";
import { stepShape } from "./stepShape";
import { useOpenOnHold } from "./useOpenOnHold";
import { useStepDrop } from "./useStepDrop";
import type { WorkflowDraft } from "./useWorkflowDraft";
import { WorkflowStepIcon } from "./WorkflowStepIcon";
import { WorkflowStepList } from "./WorkflowStepList";

type Props = {
  step: WorkflowStep;
  groupId: string | null;
  /** The kinds of the groups around the step, outermost first. */
  parents: readonly WorkflowGroupStep["kind"][];
  nextId: string | null;
  draft: WorkflowDraft;
};

export function WorkflowStepCard({ step, groupId, parents, nextId, draft }: Props) {
  const row = useRef<HTMLDivElement>(null);
  const { disabled, panel, collapsed, select, move, errors } = draft;
  const group = "steps" in step ? step : null;
  const inner = group ? [...parents, group.kind] : parents;
  const folded = collapsed.includes(step.id);
  const fitsInside = (shape: StepShape | null) => !!group && !!shape && stepFits(inner, shape);
  // The lower half of an open group's header drops a step that can go in it in as its first step.
  const into = (after: boolean, shape: StepShape | null) => !folded && after && fitsInside(shape);
  const { side, shape, dropProps } = useStepDrop((id, drop) => {
    if (into(drop.after, drop.shape)) move(id, step.id, group?.steps[0]?.id ?? null);
    else move(id, groupId, drop.after ? nextId : step.id);
  }, parents);
  useOpenOnHold(folded && side && fitsInside(shape) ? step.id : null, draft.expand);
  const dropClass = !side ? "" : into(side === "after", shape) ? " drop-into" : ` drop-${side}`;
  const active = panel?.kind === "edit" && panel.id === step.id;
  const label = workflowStepLabel(step);
  const hasError = (steps: readonly WorkflowStep[]): boolean =>
    steps.some((child) => errors.has(child.id) || ("steps" in child && hasError(child.steps)));
  const error = errors.get(step.id) ?? (folded && group && hasError(group.steps) && "Check the steps inside.");

  return (
    <div className={`workflow-step${group ? " workflow-group" : ""}${dropClass}`}>
      <div ref={row} className="workflow-row" {...dropProps}>
        <span className="workflow-handle" aria-hidden="true" data-tooltip="Drag to move" draggable={!disabled}
          onDragStart={(event) => stepDrag.start(event, step.id, stepShape(step), row.current)}>⠿</span>
        <button type="button" className="workflow-node" disabled={disabled} aria-pressed={active}
          onClick={() => select(step.id)}>
          <WorkflowStepIcon kind={step.kind} />
          <span className="workflow-label">
            <span title={label}>{label}</span>
            {error && <span className="workflow-error">{error}</span>}
          </span>
          {step.kind === "prompt" && step.agent && <span className="workflow-badge">{AGENT_LABELS[step.agent]}</span>}
          {step.kind === "prompt" && step.needsOk && <span className="workflow-badge approval">Approval</span>}
          {step.kind === "repeat" && <span className="workflow-meta">Max {step.max}</span>}
          {group && folded && (
            <span className="workflow-meta">{group.steps.length} {group.steps.length === 1 ? "step" : "steps"}</span>
          )}
        </button>
        {group && (
          <button type="button" className="workflow-fold" disabled={disabled} aria-expanded={!folded}
            aria-label={`${folded ? "Expand" : "Collapse"} ${label}`} onClick={() => draft.toggle(step.id)}>
            <ChevronIcon />
          </button>
        )}
      </div>
      {group && !folded && <WorkflowStepList steps={group.steps} groupId={step.id} parents={inner} draft={draft} />}
    </div>
  );
}
