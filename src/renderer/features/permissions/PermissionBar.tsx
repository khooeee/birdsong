import { useState } from "react";
import type { AgentPermissionRequest } from "../../../shared/agentPermissionRequest";
import "./permissionBar.css";

/** The tool call a session waits on while agent permissions are set to Ask: what it runs and the agent's choices. */
export function PermissionBar({ sessionId, request }: { sessionId: string; request: AgentPermissionRequest }) {
  const [answering, setAnswering] = useState<string | null>(null);
  const busy = answering === request.requestId;
  const answer = async (optionId: string) => {
    setAnswering(request.requestId);
    const answered = await window.birdsong.answerPermission(sessionId, request.requestId, optionId).catch(() => false);
    // An answered request leaves the session; a stale one stays until the session list catches up.
    if (!answered) setAnswering(null);
  };
  return (
    <div className="permission-bar" role="alert">
      <div className="permission-bar-title">
        <strong>Needs approval</strong> {request.title}
      </div>
      {request.detail ? <pre className="permission-bar-detail">{request.detail}</pre> : null}
      <div className="composer-actions">
        {request.options.map((option) => (
          <button
            key={option.optionId}
            type="button"
            className={option.kind === "allow_once" ? "btn primary" : "btn"}
            disabled={busy}
            onClick={() => void answer(option.optionId)}
          >
            {option.name}
          </button>
        ))}
      </div>
    </div>
  );
}
