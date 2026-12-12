import { useState } from "react";
import type { Workflow } from "../../../shared/workflow";
import { getAppSettingsCache } from "../settings/appSettingsCache";
import { exampleWorkflow } from "./exampleWorkflow";
import { newStep } from "./newStep";
import type { useWorkflowsEditor } from "./useWorkflowsEditor";
import { WorkflowForm } from "./WorkflowForm";
import { workflowSummary } from "./workflowSummary";
import "../crons/crons.css";
import "./workflows.css";

/** Settings → Workflows: list, add, edit and delete workflows. The Settings footer shows its errors. */
export function WorkflowsSettingsFields({ editor, busy }: { editor: ReturnType<typeof useWorkflowsEditor>; busy: boolean }) {
  const { snapshot, error, editing, edit, cancelEdit, save, addRef } = editor;
  // What Add starts from.
  const [blank, setBlank] = useState<Workflow>({ name: "", steps: [] });
  const blocked = busy || editor.blocked;
  const workflows = snapshot?.workflows ?? [];
  const add = (from: Workflow) => {
    setBlank(from);
    edit(-1);
  };
  const saveEntry = (entry: Workflow) =>
    save(editing === -1 ? [...workflows, entry] : workflows.map((workflow, i) => (i === editing ? entry : workflow)));

  if (editing !== null) {
    const workflow = workflows[editing];
    return (
      <WorkflowForm key={editing} workflow={workflow ?? blank} title={workflow ? "Edit workflow" : "New workflow"}
        busy={blocked} onSave={saveEntry} onCancel={cancelEdit} />
    );
  }
  return (
    <>
      <p className="crons-hint">A workflow sends an agent one prompt after another. It can snooze between prompts and branch or repeat based on how a step ended. Pick one in New Session to run it. Changes to workflows save right away.</p>
      {snapshot?.errors.length ? <div className="crons-error" role="alert">{snapshot.errors.join("; ")}</div> : null}
      {!snapshot && !error && <p>Loading workflows…</p>}
      {snapshot && !snapshot.errors.length && !workflows.length && <p className="crons-hint">No workflows yet.</p>}
      <ul className="crons-list">
        {workflows.map((workflow, index) => (
          <li key={workflow.name} className="cron-row">
            <div className="cron-details">
              <h3>{workflow.name}</h3>
              <p className="cron-summary">{workflowSummary(workflow)}</p>
            </div>
            <div className="cron-actions">
              <button type="button" className="btn" disabled={blocked} onClick={() => edit(index)}>Edit</button>
              <button type="button" className="btn" disabled={blocked} aria-label={`Delete workflow: ${workflow.name}`}
                onClick={() => void save(workflows.filter((_, i) => i !== index))}>Delete</button>
            </div>
          </li>
        ))}
      </ul>
      <div className="workflow-add">
        <button ref={addRef} type="button" className="btn primary" disabled={blocked}
          onClick={() => add({ name: "", steps: [newStep("prompt")] })}>Add workflow</button>
        {!workflows.length && (
          <button type="button" className="btn" disabled={blocked}
            onClick={() => add(exampleWorkflow(getAppSettingsCache().lastAgent))}>
            Create "Ship Feature" sample workflow
          </button>
        )}
      </div>
    </>
  );
}
