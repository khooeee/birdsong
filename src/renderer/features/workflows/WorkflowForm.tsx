import { useState, type FormEvent } from "react";
import type { Workflow, WorkflowStep } from "../../../shared/workflow";
import { newStep } from "./newStep";
import type { StepActions } from "./StepActions";
import { addStep, editStep, moveStep } from "./stepEdits";
import { WorkflowStepList } from "./WorkflowStepList";

/** Add or edit a workflow: its name and its steps. Settings shows what is wrong with it after a save. */
export function WorkflowForm({ workflow, title, busy, onSave, onCancel }: {
  workflow: Workflow;
  title: string;
  busy: boolean;
  onSave: (workflow: Workflow) => Promise<void>;
  onCancel: () => void;
}) {
  const [name, setName] = useState(workflow.name);
  const [steps, setSteps] = useState<WorkflowStep[]>(workflow.steps);
  const actions: StepActions = {
    disabled: busy,
    change: (step) => setSteps((current) => editStep(current, step.id, () => step)),
    remove: (id) => setSteps((current) => editStep(current, id, () => null)),
    add: (kind, groupId) => setSteps((current) => addStep(current, newStep(kind), groupId, null)),
    move: (id, groupId, beforeId) => setSteps((current) => moveStep(current, id, groupId, beforeId)),
  };
  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (!busy) void onSave({ name: name.trim(), steps });
  };

  return (
    <form className="cron-form" onSubmit={submit}>
      <h3>{title}</h3>
      <label>
        Name
        <input autoFocus required value={name} disabled={busy} placeholder="Ship feature"
          onChange={(event) => setName(event.target.value)} />
      </label>
      <WorkflowStepList steps={steps} groupId={null} actions={actions} />
      <div className="cron-actions">
        <button type="button" className="btn" disabled={busy} onClick={onCancel}>Cancel</button>
        <button type="submit" className="btn primary" disabled={busy || !name.trim() || !steps.length}>
          {busy ? "Saving…" : "Save workflow"}
        </button>
      </div>
    </form>
  );
}
