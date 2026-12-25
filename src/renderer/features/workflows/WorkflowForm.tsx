import { useEffect, useId, useLayoutEffect, useRef, useState, type FormEvent } from "react";
import type { Workflow, WorkflowWaitStep } from "../../../shared/workflow";
import { Modal } from "../modals/Modal";
import { WorkflowIcon } from "../settings/WorkflowIcon";
import { useWorkflowDraft } from "./useWorkflowDraft";
import { WorkflowInspector } from "./WorkflowInspector";
import { WorkflowStepList } from "./WorkflowStepList";

// Pin defaults to on. Unchecking and rechecking it restores the original setting.
function stepValues(steps: Workflow["steps"]): string {
  return JSON.stringify(steps, (key, value) => key === "pin" && value === true ? undefined : value);
}

export function WorkflowForm({ workflow, waits, isNew, busy, error, onDirtyChange, onSave, onCancel }: {
  waits: WorkflowWaitStep["until"][];
  workflow: Workflow;
  isNew: boolean;
  busy: boolean;
  error: string | null;
  onDirtyChange: (dirty: boolean) => void;
  onSave: (workflow: Workflow) => Promise<void>;
  onCancel: () => void;
}) {
  const titleId = useId();
  const nameRef = useRef<HTMLInputElement>(null);
  const graph = useRef<HTMLDivElement>(null);
  const [name, setName] = useState(workflow.name);
  const draft = useWorkflowDraft(workflow.steps, busy, waits);
  const { steps, panel } = draft;
  const canSave = !busy && !!name.trim() && steps.length > 0;
  const dirty = isNew ? !!name.trim() || steps.length > 0
    : name.trim() !== workflow.name || stepValues(steps) !== stepValues(workflow.steps);
  useEffect(() => onDirtyChange(dirty), [dirty, onDirtyChange]);

  useLayoutEffect(() => {
    const selected = graph.current?.querySelector<HTMLElement>('[aria-pressed="true"]');
    selected?.scrollIntoView({ block: "nearest" });
  }, [panel, draft.selection?.index, draft.selection?.groupId]);

  const closePanel = () => {
    graph.current?.querySelector<HTMLElement>('[aria-pressed="true"]')?.focus();
    draft.close();
  };

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (canSave && draft.validate()) void onSave({ name: name.trim(), steps });
  };

  return (
    <Modal className="modal workflow-editor" aria-labelledby={titleId} initialFocusRef={nameRef}
      dismissDisabled={busy} onClose={onCancel}
      onCancel={(event) => {
        if (panel) {
          event.preventDefault();
          closePanel();
        }
      }}>
      <form noValidate onSubmit={submit}>
        <header className="workflow-toolbar">
          <h2 id={titleId}><WorkflowIcon />{isNew ? "New workflow" : "Edit workflow"}</h2>
          <input ref={nameRef} required aria-label="Workflow name" value={name} disabled={busy}
            placeholder="Workflow name" onChange={(event) => setName(event.target.value)} />
        </header>
        <div className="workflow-body">
          <div className="workflow-graph" ref={graph} role="region" aria-label="Workflow steps">
            <WorkflowStepList steps={steps} groupId={null} parents={[]} draft={draft} />
          </div>
          {panel && <WorkflowInspector draft={draft} onClose={closePanel} />}
        </div>
        <footer className="workflow-toolbar">
          {error && <div className="settings-warning" role="alert">{error}</div>}
          <button type="button" className="btn" disabled={busy} onClick={onCancel}>Cancel</button>
          <button type="submit" className="btn primary" disabled={!canSave}>
            {busy ? "Saving…" : "Save workflow"}
          </button>
        </footer>
      </form>
    </Modal>
  );
}
