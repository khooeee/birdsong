import { enabledSnoozeTypes } from "../../../shared/enabledSnoozeTypes";
import type { SnoozePreference } from "../../../shared/snoozePreferences";
import type { Workflow } from "../../../shared/workflow";
import { getAppSettingsCache } from "../settings/appSettingsCache";
import { exampleWorkflow } from "./exampleWorkflow";
import { stepCountLabel } from "./stepCountLabel";
import type { useWorkflowsEditor } from "./useWorkflowsEditor";
import { WorkflowForm } from "./WorkflowForm";
import "../crons/crons.css";
import "../settings/settingsCards.css";
import "./workflows.css";

/** Settings → Workflows. Keep the list in place behind the editor. */
export function WorkflowsSettingsFields({ editor, busy, snoozeTypes }: {
  editor: ReturnType<typeof useWorkflowsEditor>;
  busy: boolean;
  snoozeTypes: SnoozePreference[];
}) {
  const waits = enabledSnoozeTypes(snoozeTypes).flatMap((entry) => entry.workflow ? [entry.key] : []);
  const { snapshot, error, editing, edit, cancelEdit, save, addRef, add, newWorkflow } = editor;
  const blocked = busy || editor.blocked;
  const workflows = snapshot?.workflows ?? [];
  const saveEntry = (entry: Workflow) =>
    save(editing === -1 ? [...workflows, entry] : workflows.map((workflow, i) => (i === editing ? entry : workflow)));

  return (
    <>
      <p className="crons-hint">Connect prompts, snoozes, branches and loops. Run a saved workflow from New Session or schedule it in Crons. Changes save separately from Settings.</p>
      {snapshot?.errors.length ? <div className="crons-error" role="alert">{snapshot.errors.join("; ")}</div> : null}
      {!snapshot && !error && <p>Loading workflows…</p>}
      {snapshot && !snapshot.errors.length && !workflows.length && <p className="crons-hint">No workflows yet.</p>}
      <ul className="settings-cards">
        {workflows.map((workflow, index) => (
          <li key={workflow.name} className="settings-card workflow-card">
            <button type="button" className="workflow-card-open" disabled={blocked}
              aria-label={`Edit workflow: ${workflow.name}`} onClick={() => edit(index)}>
              <strong>{workflow.name}</strong>
              <span>{stepCountLabel(workflow)}</span>
            </button>
            <div className="cron-actions">
              <button type="button" className="btn" disabled={blocked}
                aria-label={`Export workflow: ${workflow.name}`}
                onClick={() => void editor.exportWorkflow(workflow)}>Export</button>
              <button type="button" className="btn workflow-card-delete" disabled={blocked}
                aria-label={`Delete workflow: ${workflow.name}`}
                onClick={() => void save(workflows.filter((_, i) => i !== index))}>Delete</button>
            </div>
          </li>
        ))}
      </ul>
      <div className="workflow-add">
        <button ref={addRef} type="button" className="btn primary" disabled={blocked}
          onClick={() => add({ name: "", steps: [] })}>Add workflow</button>
        <button type="button" className="btn" disabled={blocked}
          onClick={() => void editor.importWorkflow()}>Import workflow</button>
        {!workflows.length && waits.includes("checks") && (
          <button type="button" className="btn" disabled={blocked}
            onClick={() => add(exampleWorkflow(getAppSettingsCache().lastAgent))}>
            Create "Ship Feature" sample workflow
          </button>
        )}
      </div>
      {editing !== null && (
        <WorkflowForm waits={waits} workflow={workflows[editing] ?? newWorkflow} title={editing < 0 ? "New workflow" : "Edit workflow"}
          busy={blocked} error={error} onSave={saveEntry} onCancel={cancelEdit} />
      )}
    </>
  );
}
