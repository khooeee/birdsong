import { useRef } from "react";
import { Modal } from "../modals/Modal";
import { AgentUsageCard } from "./AgentUsageCard";
import { useAgentUsage } from "./useAgentUsage";
import "./usage.css";

/** Usage and limits for every installed agent, read fresh each time it opens. */
export function UsageModal({ onClose }: { onClose: () => void }) {
  const { agents, usage, error, reading, refresh, consumeReset, resetBusy } = useAgentUsage();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const now = Date.now();

  return (
    <Modal ref={dialogRef} initialFocusRef={closeRef}
      className="modal usage-modal" aria-labelledby="usage-title" onClose={onClose}>
      <div className="usage-header">
        <h2 id="usage-title">Usage</h2>
        <div className="usage-actions">
          <button type="button" className="btn" disabled={reading} onClick={refresh}>
            {reading ? "Reading…" : "Refresh"}
          </button>
          <button ref={closeRef} type="button" className="btn" onClick={() => dialogRef.current?.close()}>Close</button>
        </div>
      </div>
      <div className="usage-body">
        {error && <p className="usage-error" role="alert">{error}</p>}
        {agents?.length === 0 && <p className="usage-dim">No agents with usage are installed.</p>}
        <ul className="usage-list">
          {agents?.map(({ agent, name }) => (
            <AgentUsageCard key={agent} name={name} usage={usage[agent]} now={now} resetBusy={resetBusy}
              onUseReset={(creditId) => consumeReset(agent, creditId)} />
          ))}
        </ul>
      </div>
    </Modal>
  );
}
