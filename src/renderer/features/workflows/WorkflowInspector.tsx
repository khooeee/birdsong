import { useLayoutEffect, useRef } from "react";
import { workflowOutcomes } from "../../../shared/workflowOutcomes";
import { newStepKinds } from "./newStepKinds";
import { OutcomeSelect } from "./OutcomeSelect";
import { PromptStepFields } from "./PromptStepFields";
import { RepeatStepFields } from "./RepeatStepFields";
import type { WorkflowDraft } from "./useWorkflowDraft";
import { WaitStepFields } from "./WaitStepFields";
import { WorkflowStepIcon } from "./WorkflowStepIcon";
import { WrapInRepeat } from "./WrapInRepeat";

export function WorkflowInspector({ draft, onClose }: { draft: WorkflowDraft; onClose: () => void }) {
  const inspector = useRef<HTMLElement>(null);
  const { panel, selection, disabled } = draft;
  const type = newStepKinds.find(({ kind }) => kind === selection?.step.kind);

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
        if (panel.groupId !== null && (kind === "if" || kind === "repeat")) return null;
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
  const { disabled, change, move, errors } = draft;
  const { step, siblings, index, groupId } = selection;
  const outcomes = step.kind === "if" ? workflowOutcomes(draft.steps.slice(0, index).reverse())
    : step.kind === "repeat" ? workflowOutcomes(step.steps) : [];
  const hasChildren = "steps" in step && step.steps.length > 0;

  return (
    <div className="workflow-details">
      {errors.has(step.id) && <div role="alert" className="workflow-error">{errors.get(step.id)}</div>}
      {step.kind === "prompt" && <PromptStepFields step={step} disabled={disabled} onChange={change} />}
      {step.kind === "wait" && <WaitStepFields step={step} disabled={disabled} onChange={change} />}
      {step.kind === "if" && (
        <>
          <OutcomeSelect label="Run these steps if the last outcome is" value={step.outcome}
            options={outcomes} disabled={disabled}
            onChange={(outcome) => change({ ...step, outcome })} />
          <p className="crons-hint">{outcomes.length
            ? "If the outcome doesn’t match, Birdsong skips this group."
            : "Set outcomes on an earlier prompt or add a GitHub snooze above this group."}</p>
        </>
      )}
      {step.kind === "repeat" && (
        <>
          <RepeatStepFields step={step} outcomes={outcomes} disabled={disabled} onChange={change} />
          <p className="crons-hint">{outcomes.length
            ? "The loop ends as soon as a step returns this outcome. If the limit is reached first, the workflow pauses."
            : "Set outcomes on a prompt inside this loop or add a GitHub snooze. Then choose which outcome ends the loop."}</p>
        </>
      )}
      {"steps" in step && (
        <button type="button" className="btn" disabled={disabled}
          onClick={() => draft.insert(step.id, null)}>＋ Add step inside</button>
      )}
      {!groupId && !("steps" in step) && <WrapInRepeat draft={draft} index={index} />}
      <div className="workflow-actions">
        <button type="button" className="btn" disabled={disabled || index === 0} aria-label="Move step up"
          onClick={() => move(step.id, groupId, siblings[index - 1].id)}>↑</button>
        <button type="button" className="btn" disabled={disabled || index === siblings.length - 1} aria-label="Move step down"
          onClick={() => move(step.id, groupId, siblings[index + 2]?.id ?? null)}>↓</button>
        {hasChildren && (
          <button type="button" className="btn" disabled={disabled} onClick={() => draft.ungroup(index)}>Ungroup</button>
        )}
        <button type="button" className="btn workflow-remove" disabled={disabled} onClick={() => draft.remove(step.id)}>
          {hasChildren ? "Delete group and steps" : "Delete step"}
        </button>
      </div>
    </div>
  );
}
