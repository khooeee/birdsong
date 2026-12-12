import type { AgentPermissionRequest } from "../../../shared/agentPermissionRequest";
import { useAgentReply } from "../chat/useAgentReply";
import "./permissionBar.css";

/** The tool call a session waits on while agent permissions are set to Ask: what it runs and the agent's choices. */
export function PermissionBar({ sessionId, request }: { sessionId: string; request: AgentPermissionRequest }) {
  const { busy, reply } = useAgentReply((optionId: string) =>
    window.birdsong.answerPermission(sessionId, request.requestId, optionId),
  );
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
            onClick={() => void reply(option.optionId)}
          >
            {option.name}
          </button>
        ))}
      </div>
    </div>
  );
}
