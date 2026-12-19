import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent } from "react";
import { ipcErrorMessage } from "../../../shared/ipcErrorMessage";
import type { Session } from "../../../shared/session";
import { Modal } from "../modals/Modal";
import { ModalSelect } from "../modals/ModalSelect";
import "./runWorkflowDialog.css";

/** Run Workflow…: picks a saved workflow and its optional input, then runs it in an open session. */
export function RunWorkflowDialog({ session, onDismiss }: { session: Session; onDismiss: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const field = useRef<HTMLTextAreaElement>(null);
  // Null until the saved workflows load.
  const [names, setNames] = useState<string[] | null>(null);
  const [name, setName] = useState("");
  const [input, setInput] = useState("");
  const [running, setRunning] = useState(false);
  const [error, setError] = useState("");
  const [fileError, setFileError] = useState("");

  useEffect(() => {
    let live = true;
    void window.birdsong.getWorkflows().then(
      ({ workflows, errors }) => {
        if (!live) return;
        setNames(workflows.map((workflow) => workflow.name));
        setName(workflows[0]?.name ?? "");
        if (errors.length) setFileError(`workflows.json needs fixing: ${errors.join("; ")}`);
      },
      (err) => {
        if (!live) return;
        setNames([]);
        setFileError(ipcErrorMessage(err));
      },
    );
    return () => { live = false; };
  }, []);

  const canRun = !running && !!name && !fileError;

  const run = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!canRun) return;
    setRunning(true);
    setError("");
    try {
      await window.birdsong.startWorkflow(session.id, name, input);
      dialog.current?.close();
    } catch (err) {
      setError(ipcErrorMessage(err));
      setRunning(false);
    }
  };

  // Enter runs, Shift+Enter adds a line; holding Enter runs once.
  const runOnEnter = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key !== "Enter" || event.shiftKey || event.nativeEvent.isComposing) return;
    event.preventDefault();
    if (!event.repeat) event.currentTarget.form?.requestSubmit();
  };

  return (
    <Modal ref={dialog} className="run-workflow-dialog" aria-labelledby="run-workflow-title"
      initialFocusRef={field} dismissDisabled={running} onClose={onDismiss}>
      <form className="modal" onSubmit={(event) => void run(event)}>
        <h2 id="run-workflow-title">Run Workflow</h2>
        {names?.length === 0 && !fileError ? (
          <p>No saved workflows yet. Add one in Settings → Workflows.</p>
        ) : (
          <label>
            Workflow
            <ModalSelect value={name} disabled={running || !names?.length}
              onChange={(event) => {
                setName(event.target.value);
                setError("");
              }}>
              {names?.map((item) => <option key={item} value={item}>{item}</option>)}
            </ModalSelect>
          </label>
        )}
        <label>
          Input (optional)
          <textarea ref={field} rows={4} value={input} disabled={running}
            placeholder="Available to workflow steps as {{input}}"
            onChange={(event) => setInput(event.target.value)} onKeyDown={runOnEnter} />
        </label>
        {(fileError || error) && <p className="run-workflow-error" role="alert">{fileError || error}</p>}
        <div className="run-workflow-actions">
          <button type="button" className="btn" disabled={running} onClick={() => dialog.current?.close()}>Cancel</button>
          <button type="submit" className="btn primary" disabled={!canRun}>{running ? "Starting…" : "Run"}</button>
        </div>
      </form>
    </Modal>
  );
}
