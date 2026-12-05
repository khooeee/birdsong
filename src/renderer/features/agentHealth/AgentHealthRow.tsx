import type { AgentHealth } from "../../../shared/agentHealth";
import type { AgentKind } from "../../../shared/agentKind";
import { AgentSignInCell } from "./AgentSignInCell";
import type { AgentUpdateNote } from "./AgentUpdateNote";
import { AgentVersionCell } from "./AgentVersionCell";

/** One agent in the Agent Health table: name, version with its Update button, and sign-in. */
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
      <AgentVersionCell health={health} note={note} updating={updating} updateBusy={updateBusy}
        onUpdate={() => onUpdate(agent)} />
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
      {installed ? <AgentSignInCell signIn={health.signIn} loginCommand={health.loginCommand} /> : <td />}
    </tr>
  );
}
