import type { AgentHealth } from "../../../shared/agentHealth";
import type { AgentKind } from "../../../shared/agentKind";
import { AgentSignInCell } from "./AgentSignInCell";
import { AgentUpdateCell } from "./AgentUpdateCell";
import type { AgentUpdateNote } from "./AgentUpdateNote";

/** One agent's install, versions, sign-in, and update action. */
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
    <tr className={health && !installed ? "missing" : undefined}>
      <th scope="row">{name}</th>
      <td>
        {installed ? (
          <span title={health.path}>{health.version ?? "Unknown version"}</span>
        ) : (
          <span className="health-dim">{health ? "Not installed" : !note && "Checking…"}</span>
        )}
      </td>
      <td>
        {installed && (
          <>
            <div>{health.latestVersion ?? "Couldn’t check"}</div>
            {health.updateAvailable && <div className="health-latest-status">Outdated</div>}
            {health.latestVersion && health.version && health.updateAvailable === undefined && (
              <div>Couldn’t compare</div>
            )}
          </>
        )}
      </td>
      <td>{installed && health.source}</td>
      <td>{installed && health.adapterVersion}</td>
      {installed ? <AgentSignInCell signIn={health.signIn} loginCommand={health.loginCommand} /> : <td />}
      <AgentUpdateCell name={name} command={installed && health.updateAvailable ? health.updateCommand : undefined}
        note={note} updating={updating} updateBusy={updateBusy} onUpdate={() => onUpdate(agent)} />
    </tr>
  );
}
