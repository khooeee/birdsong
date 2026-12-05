import type { AgentHealth } from "../../../shared/agentHealth";
import type { AgentKind } from "../../../shared/agentKind";
import { AgentSignInLine } from "./AgentSignInLine";
import type { AgentUpdateNote } from "./AgentUpdateNote";

/** One agent in the Agent Health window: install, version, sign-in, and its Update button. */
export function AgentHealthRow({ agent, name, health, note, updating, updateBusy, onUpdate }: {
  agent: AgentKind;
  name: string;
  health: AgentHealth | undefined;
  note: AgentUpdateNote | undefined;
  /** This agent is updating. */
  updating: boolean;
  /** Some agent is updating; updates run one at a time. */
  updateBusy: boolean;
  onUpdate: (agent: AgentKind) => void;
}) {
  const installed = health?.path !== undefined;
  return (
    <li className={`health-agent ${health && !installed ? "missing" : ""}`}>
      <div className="health-agent-header">
        <h3>{name}</h3>
        {installed && health.updateCommand && (
          <button type="button" className="btn" disabled={updateBusy} data-tooltip={`Runs ${health.updateCommand}`}
            data-tooltip-align="end" onClick={() => onUpdate(agent)}>
            {updating ? "Updating…" : "Update"}
          </button>
        )}
      </div>
      {!health ? (!note && <p className="health-dim">Checking…</p>) : !installed ? (
        <p className="health-dim">Not installed</p>
      ) : (
        <>
          <p title={health.path}>
            {health.version ?? "Unknown version"}
            <span className="health-dim"> · {health.source}</span>
          </p>
          {health.adapterVersion && (
            <p className="health-dim">ACP adapter {health.adapterVersion}, bundled with Birdsong</p>
          )}
          <AgentSignInLine signIn={health.signIn} loginCommand={health.loginCommand} />
        </>
      )}
      {note && (
        <p className={note.ok ? undefined : "health-error"} role={note.ok ? "status" : "alert"}>{note.message}</p>
      )}
    </li>
  );
}
