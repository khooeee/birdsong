import type { WorkflowRepeatStep } from "../../../shared/workflow";
import { OutcomeChecks } from "./OutcomeChecks";

export function RepeatStepFields({ step, outcomes, disabled, onChange }: {
  step: WorkflowRepeatStep;
  outcomes: string[];
  disabled: boolean;
  onChange: (step: WorkflowRepeatStep) => void;
}) {
  return (
    <>
      <OutcomeChecks label="Until a step ends as" value={step.until} options={outcomes} disabled={disabled}
        onChange={(until) => onChange({ ...step, until })} />
      <label>
        Max rounds
        <input type="number" required min={1} max={50} value={step.max || ""} disabled={disabled}
          onChange={(event) => onChange({ ...step, max: event.target.valueAsNumber || 0 })} />
      </label>
    </>
  );
}
