import { useState } from "react";
import { AGENT_LABELS } from "../../../shared/agentLabels";
import type { AgentKind } from "../../../shared/agentKind";
import type { WorkflowPromptStep } from "../../../shared/workflow";
import { ModalSelect } from "../modals/ModalSelect";
import { OutcomeListField } from "./OutcomeListField";
import { WorkflowSessionConfig } from "./WorkflowSessionConfig";

const APPROVAL_TOOLTIP = "When the agent finishes this step, the workflow pauses and shows you its result. "
  + "Approve to continue, or Request changes to have the agent revise this step.";

export function PromptStepFields({ step, disabled, onChange }: {
  step: WorkflowPromptStep;
  disabled: boolean;
  onChange: (step: WorkflowPromptStep) => void;
}) {
  const [advanced, setAdvanced] = useState(!!(step.modelValue || step.effortValue || step.outcomes?.length || step.pin === false));
  return (
    <>
      <div className="workflow-prompt">
        <textarea required rows={7} value={step.prompt} disabled={disabled} aria-label="Prompt"
          placeholder="What should the agent do?"
          onChange={(event) => onChange({ ...step, prompt: event.target.value })} />
        <p className="crons-hint">Use <code>{"{{input}}"}</code> for the initial request or <code>{"{{previous}}"}</code> for the last result.</p>
      </div>
      <label>
        Runs in
        <ModalSelect value={step.agent ?? ""} disabled={disabled}
          onChange={(event) => onChange({
            ...step, agent: (event.target.value || undefined) as AgentKind | undefined,
            modelValue: undefined, effortValue: undefined,
          })}>
          <option value="">This session</option>
          {Object.entries(AGENT_LABELS).map(([kind, label]) => <option key={kind} value={kind}>New {label} session</option>)}
        </ModalSelect>
      </label>
      <label className="modal-check" data-tooltip={APPROVAL_TOOLTIP}>
        <input type="checkbox" checked={step.needsOk === true} disabled={disabled}
          onChange={(event) => onChange({ ...step, needsOk: event.target.checked || undefined })} />
        Require user approval before continuing
      </label>
      <details open={advanced} onToggle={(event) => setAdvanced(event.currentTarget.open)}>
        <summary>{step.agent ? "Session options and outcomes" : "Outcomes"}</summary>
        {advanced && (
          <div className="workflow-details">
            {step.agent && (
              <>
                <label className="modal-check">
                  <input type="checkbox" checked={step.pin ?? true} disabled={disabled}
                    onChange={(event) => onChange({ ...step, pin: event.target.checked })} />
                  Pin new session
                </label>
                <WorkflowSessionConfig key={step.agent} agent={step.agent} modelValue={step.modelValue}
                  effortValue={step.effortValue} disabled={disabled}
                  onChange={(modelValue, effortValue) => onChange({ ...step, modelValue, effortValue })} />
              </>
            )}
            <OutcomeListField outcomes={step.outcomes ?? []} disabled={disabled}
              onChange={(outcomes) => onChange({ ...step, outcomes: outcomes.length ? outcomes : undefined })} />
          </div>
        )}
      </details>
    </>
  );
}
