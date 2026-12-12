import { useRef } from "react";
import { AGENT_LABELS } from "../../../shared/agentLabels";
import { orList } from "../../../shared/orList";
import type { WorkflowStep } from "../../../shared/workflow";
import { workflowStepLabel } from "../../../shared/workflowStepLabel";
import { ChevronIcon } from "../explorer/ChevronIcon";
import { stepDrag } from "./stepDrag";
import { useOpenOnHold } from "./useOpenOnHold";
import { useStepDrop } from "./useStepDrop";
import type { WorkflowDraft } from "./useWorkflowDraft";
import { WorkflowStepIcon } from "./WorkflowStepIcon";
import { WorkflowStepList } from "./WorkflowStepList";

type Props = {
  step: WorkflowStep;
  groupId: string | null;
  nextId: string | null;
  draft: WorkflowDraft;
};

function summary(step: WorkflowStep) {
  if (step.kind === "if") return step.outcomes.length ? `If last outcome is ${orList(step.outcomes)}` : "If · Choose an outcome";
  if (step.kind === "repeat") return step.until.length ? `Repeat until ${orList(step.until)}` : "Repeat · Choose an outcome";
  return workflowStepLabel(step);
}

export function WorkflowStepCard({ step, groupId, nextId, draft }: Props) {
  const row = useRef<HTMLDivElement>(null);
  const { disabled, panel, collapsed, select, move, errors } = draft;
  const group = "steps" in step ? step : null;
  const folded = collapsed.includes(step.id);
  // The lower half of an open group's header drops an action in as its first step.
  const into = (after: boolean, isGroup: boolean) => !!group && !folded && after && !isGroup;
  const { side, isGroup, dropProps } = useStepDrop((id, drop) => {
    if (into(drop.after, drop.isGroup)) move(id, step.id, group?.steps[0]?.id ?? null);
    else move(id, groupId, drop.after ? nextId : step.id);
  }, groupId === null);
  useOpenOnHold(group && folded && side && !isGroup ? step.id : null, draft.expand);
  const dropClass = !side ? "" : into(side === "after", isGroup) ? " drop-into" : ` drop-${side}`;
  const active = panel?.kind === "edit" && panel.id === step.id;
  const label = summary(step);
  const error = errors.get(step.id) ?? (folded && group?.steps.some((child) => errors.has(child.id)) && "Check the steps inside.");

  return (
    <div className={`workflow-step${group ? " workflow-group" : ""}${dropClass}`}>
      <div ref={row} className="workflow-row" {...dropProps}>
        <span className="workflow-handle" aria-hidden="true" data-tooltip="Drag to move" draggable={!disabled}
          onDragStart={(event) => stepDrag.start(event, step.id, !!group, row.current)}>⠿</span>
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
      {group && !folded && <WorkflowStepList steps={group.steps} groupId={step.id} draft={draft} />}
    </div>
  );
}
