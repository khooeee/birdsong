import type { WorkflowWaitStep } from "../../../shared/workflow";
import { WORKFLOW_WAITS } from "../../../shared/workflowWaits";
import { ModalSelect } from "../modals/ModalSelect";

export function WaitStepFields({ step, disabled, onChange }: {
  step: WorkflowWaitStep;
  disabled: boolean;
  onChange: (step: WorkflowWaitStep) => void;
}) {
  const { outcomes } = WORKFLOW_WAITS[step.until];
  const setUntil = (until: WorkflowWaitStep["until"]) =>
    onChange({ ...step, until, minutes: until === "time" ? step.minutes ?? 10 : undefined });
  return (
    <>
      <div className="workflow-fields">
        <label>
          Snooze until
          <ModalSelect value={step.until} disabled={disabled}
            onChange={(event) => setUntil(event.target.value as WorkflowWaitStep["until"])}>
            {Object.entries(WORKFLOW_WAITS).map(([until, { label }]) => <option key={until} value={until}>{label}</option>)}
          </ModalSelect>
        </label>
        {step.until === "time" && (
          <label>
            Minutes
            <input type="number" required min={1} value={step.minutes || ""} disabled={disabled}
              onChange={(event) => onChange({ ...step, minutes: event.target.valueAsNumber || 0 })} />
          </label>
        )}
      </div>
      {outcomes.length > 0 && <p className="crons-hint">Ends as {outcomes.join(", ")}.</p>}
    </>
  );
}
