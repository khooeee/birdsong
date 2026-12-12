import type { WorkflowRepeatStep } from "../../../shared/workflow";
import { OutcomeSelect } from "./OutcomeSelect";

export function RepeatStepFields({ step, outcomes, disabled, onChange }: {
  step: WorkflowRepeatStep;
  outcomes: string[];
  disabled: boolean;
  onChange: (step: WorkflowRepeatStep) => void;
}) {
  return (
    <div className="workflow-fields">
      <OutcomeSelect label="Until a step ends as" value={step.until} options={outcomes} disabled={disabled}
        hint="No step inside has an outcome yet." onChange={(until) => onChange({ ...step, until })} />
      <label>
        At most
        <input type="number" required min={1} max={50} value={step.max || ""} disabled={disabled}
          onChange={(event) => onChange({ ...step, max: event.target.valueAsNumber || 0 })} />
      </label>
    </div>
  );
}
