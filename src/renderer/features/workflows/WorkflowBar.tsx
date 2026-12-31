import { useState } from "react";
import { ipcErrorMessage } from "../../../shared/ipcErrorMessage";
import type { WorkflowProgress } from "../../../shared/workflowProgress";
import { ChevronIcon } from "../explorer/ChevronIcon";
import { workflowStatusLine } from "./workflowStatusLine";
import "../chat/composerBar.css";
import "./workflowBar.css";

/** The workflow a session is running: its current step, the steps before it, and buttons to move on or stop. */
export function WorkflowBar({ sessionId, workflow }: { sessionId: string; workflow: WorkflowProgress }) {
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const idle = workflow.status === "waiting" || workflow.status === "paused";
  const run = async (action: (sessionId: string) => Promise<void>) => {
    setBusy(true);
    setError(null);
    try {
      await action(sessionId);
    } catch (err) {
      setError(ipcErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className={idle || workflow.status === "approval" ? "composer-bar idle" : "composer-bar"}>
      <div className="composer-bar-row">
        <button type="button" className="composer-bar-summary" aria-expanded={open} onClick={() => setOpen(!open)}>
          <ChevronIcon />
          <span><strong>{workflow.name}</strong> · {workflowStatusLine(workflow)}</span>
        </button>
        {workflow.sessionId && (
          <button type="button" className="btn" onClick={() => void window.birdsong.setActiveTab(workflow.sessionId!)}>Open session</button>
        )}
        {idle && <button type="button" className="btn" disabled={busy} data-tooltip="Run this step again"
          onClick={() => void run(window.birdsong.retryWorkflowStep)}>Retry</button>}
        {!workflow.requiresApproval && (
          <button type="button" className="btn" disabled={busy} data-tooltip="Go to the next step"
            onClick={() => void run(window.birdsong.skipWorkflowStep)}>Skip</button>
        )}
        <button type="button" className="btn" disabled={busy} data-tooltip="End the workflow"
          onClick={() => void run(window.birdsong.stopWorkflow)}>Stop</button>
      </div>
      {(error ?? workflow.error) && <div className="composer-bar-error" role="alert">{error ?? workflow.error}</div>}
      {open && (
        <ol className="workflow-bar-steps">
          {workflow.done.map((step, index) => (
            <li key={index}>
              {step.label}{step.round ? ` · Round ${step.round}` : ""} · {step.skipped ? "skipped" : step.outcome ?? "done"}
            </li>
          ))}
          <li aria-current="step">{workflow.label}</li>
        </ol>
      )}
    </div>
  );
}
