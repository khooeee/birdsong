import { useRef } from "react";
import { AGENT_KINDS } from "../../../shared/agentKind";
import { AGENT_LABELS } from "../../../shared/agentLabels";
import { useModalKeyboard } from "../modals/useModalKeyboard";
import { AgentHealthRow } from "./AgentHealthRow";
import { useAgentHealth } from "./useAgentHealth";
import "../modals/modal.css";
import "./agentHealth.css";

/** Every agent's CLI: installed or not, its version and sign-in, checked fresh each time it opens. */
export function AgentHealthModal({ onClose }: { onClose: () => void }) {
  const { health, notes, reading, updating, refresh, update } = useAgentHealth();
  const dialogRef = useRef<HTMLDivElement>(null);
  useModalKeyboard(dialogRef, onClose, true);
  const outdated = AGENT_KINDS.filter((agent) => health[agent]?.updateAvailable === true);
  const otherAgents = AGENT_KINDS.filter((agent) => health[agent]?.updateAvailable !== true);

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div ref={dialogRef} className="modal health-modal" role="dialog" aria-modal="true"
        aria-labelledby="health-title" onClick={(event) => event.stopPropagation()}>
        <div className="health-header">
          <div>
            <h2 id="health-title">Agent Health</h2>
            {outdated.length > 0 && (
              <div className="health-update-summary">
                {outdated.length === 1 ? "1 update available" : `${outdated.length} updates available`}
              </div>
            )}
          </div>
          <div className="health-actions">
            <button type="button" className="btn" disabled={reading || updating !== null} onClick={refresh}>
              {reading ? "Checking…" : "Refresh"}
            </button>
            <button autoFocus type="button" className="btn" onClick={onClose}>Close</button>
          </div>
        </div>
        <div className="health-body">
          <table className="health-table">
            <thead>
              <tr>
                <th scope="col">Agent</th>
                <th scope="col">Installed version</th>
                <th scope="col">Latest version</th>
                <th scope="col">Install source</th>
                <th scope="col">ACP adapter</th>
                <th scope="col">Signed in</th>
                <th scope="col">Update</th>
              </tr>
            </thead>
            <tbody>
              {[...outdated, ...otherAgents].map((agent) => (
                <AgentHealthRow key={agent} agent={agent} name={AGENT_LABELS[agent]} health={health[agent]}
                  note={notes[agent]} updating={updating === agent} updateBusy={updating !== null} onUpdate={update} />
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
