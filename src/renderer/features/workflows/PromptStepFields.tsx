import { AGENT_LABELS } from "../../../shared/agentLabels";
import type { AgentKind } from "../../../shared/agentKind";
import type { WorkflowPromptStep } from "../../../shared/workflow";
import { ModalSelect } from "../modals/ModalSelect";
import { OutcomeListField } from "./OutcomeListField";
import { WorkflowSessionConfig } from "./WorkflowSessionConfig";

export function PromptStepFields({ step, disabled, onChange }: {
  step: WorkflowPromptStep;
  disabled: boolean;
  onChange: (step: WorkflowPromptStep) => void;
}) {
  return (
    <>
      <textarea required rows={3} value={step.prompt} disabled={disabled} aria-label="Prompt"
        placeholder="What the agent should do. {{input}} is what you start the workflow with, {{previous}} the last step’s result."
        onChange={(event) => onChange({ ...step, prompt: event.target.value })} />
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
      <label className="modal-check">
        <input type="checkbox" checked={step.needsOk === true} disabled={disabled}
          onChange={(event) => onChange({ ...step, needsOk: event.target.checked || undefined })} />
        Require approval before continuing
      </label>
    </>
  );
}
