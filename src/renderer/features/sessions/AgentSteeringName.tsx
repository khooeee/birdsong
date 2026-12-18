import type { AgentKind } from "../../../shared/agentKind";
import { AGENT_LABELS } from "../../../shared/agentLabels";
import "./agentSteering.css";

/** An agent's name, accented when it steers a running turn. `steers` is unknown until the agent first connects. */
export function AgentSteeringName({ agent, steers }: { agent: AgentKind; steers: boolean | undefined }) {
  const title = steers === undefined ? undefined : steers
    ? "Steers a running turn: a message sent while it works is injected mid-turn"
    : "Queues behind a running turn: a message sent while it works waits as its own turn";
  return (
    <span className={steers ? "agent-steering-name steers" : "agent-steering-name"} title={title}>
      {AGENT_LABELS[agent]}
    </span>
  );
}
