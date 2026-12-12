import { useLayoutEffect, useRef } from "react";
import { canNestGroup } from "../../../shared/canNestGroup";
import { ifOutcomeChoices } from "../../../shared/ifOutcomeChoices";
import { workflowOutcomes } from "../../../shared/workflowOutcomes";
import { listParents } from "./listParents";
import { newStepKinds } from "./newStepKinds";
import { NudgeButton } from "./NudgeButton";
import { OutcomeChecks } from "./OutcomeChecks";
import { PromptStepFields } from "./PromptStepFields";
import { RepeatStepFields } from "./RepeatStepFields";
import type { WorkflowDraft } from "./useWorkflowDraft";
import { WaitStepFields } from "./WaitStepFields";
import { WorkflowStepIcon } from "./WorkflowStepIcon";

export function WorkflowInspector({ draft, onClose }: { draft: WorkflowDraft; onClose: () => void }) {
  const inspector = useRef<HTMLElement>(null);
  const { panel, selection, disabled } = draft;
  const type = newStepKinds.find(({ kind }) => kind === selection?.step.kind);
  const parents = panel?.kind === "insert" ? listParents(draft.steps, panel.groupId) ?? [] : [];

  useLayoutEffect(() => {
    const pane = inspector.current;
    if (!pane) return;
    pane.scrollTop = 0;
    const first = pane.querySelector<HTMLElement>(".workflow-choice, textarea, select:enabled, input:enabled");
    (first ?? pane).focus({ preventScroll: true });
  }, [panel]);

  return (
    <aside ref={inspector} className="workflow-inspector" tabIndex={-1} aria-label={type?.label ?? "Add step"}>
      <header>
        <h2>{type && <WorkflowStepIcon kind={type.kind} />}{type?.label ?? "Add step"}</h2>
        <button type="button" className="workflow-close" aria-label="Close step details"
          disabled={disabled} onClick={onClose}>×</button>
      </header>
      {panel?.kind === "insert" && newStepKinds.map(({ kind, label, hint }) => {
        if (kind === "wait" && !draft.waits.length) return null;
        if ((kind === "if" || kind === "repeat") && !canNestGroup(parents, kind)) return null;
        return (
          <button key={kind} type="button" className="workflow-choice" disabled={disabled} onClick={() => draft.add(kind)}>
            <WorkflowStepIcon kind={kind} />
            <span><strong>{label}</strong>{hint}</span>
          </button>
        );
      })}
      {selection && <StepDetails key={selection.step.id} draft={draft} selection={selection} />}
    </aside>
  );
}

function StepDetails({ draft, selection }: { draft: WorkflowDraft; selection: NonNullable<WorkflowDraft["selection"]> }) {
  const { disabled, change, errors } = draft;
  const { step, path, parents } = selection;
  const outcomes = step.kind === "if" ? ifOutcomeChoices(draft.steps, path)
    : step.kind === "repeat" ? workflowOutcomes(step.steps) : [];
  const hasChildren = "steps" in step && step.steps.length > 0;

  return (
    <div className="workflow-details">
      {errors.has(step.id) && <div role="alert" className="workflow-error">{errors.get(step.id)}</div>}
      {step.kind === "prompt" && <PromptStepFields step={step} disabled={disabled} onChange={change} />}
      {step.kind === "wait" && <WaitStepFields waits={draft.waits} step={step} disabled={disabled} onChange={change} />}
      {step.kind === "if" && (
        <>
          <OutcomeChecks label="Run these steps if the last outcome is" value={step.outcomes}
            options={outcomes} disabled={disabled}
            onChange={(checked) => change({ ...step, outcomes: checked })} />
          <p className="crons-hint">{outcomes.length
            ? "Check one or more. If the outcome matches none, Birdsong skips this group."
            : parents.length
              ? "Set outcomes on a prompt in this loop or above it, or add a GitHub snooze."
              : "Set outcomes on an earlier prompt or add a GitHub snooze above this group."}</p>
        </>
      )}
      {step.kind === "repeat" && (
        <>
          <RepeatStepFields step={step} outcomes={outcomes} disabled={disabled} onChange={change} />
          <p className="crons-hint">{outcomes.length
            ? "Check one or more. The loop ends as soon as a step returns any of them. If the limit is reached first, the workflow pauses."
            : "Set outcomes on a prompt inside this loop or add a GitHub snooze. Then check which outcomes end the loop."}</p>
        </>
      )}
      <div className="workflow-actions">
        <NudgeButton draft={draft} id={step.id} way="up" />
        <NudgeButton draft={draft} id={step.id} way="down" />
        {hasChildren && (
          <button type="button" className="btn" disabled={disabled} onClick={() => draft.ungroup(step.id)}>Ungroup</button>
        )}
        <button type="button" className="btn workflow-remove" disabled={disabled} onClick={() => draft.remove(step.id)}>
          {hasChildren ? "Delete group and steps" : "Delete step"}
        </button>
      </div>
    </div>
  );
}
