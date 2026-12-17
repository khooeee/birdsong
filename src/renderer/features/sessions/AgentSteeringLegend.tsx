import type { AgentKind } from "../../../shared/agentKind";
import "./agentSteering.css";

/** Explains the agent name colors. Hidden until steering is known for one of `agents`. */
export function AgentSteeringLegend({ agents, steering }: {
  agents: readonly AgentKind[];
  steering: Partial<Record<AgentKind, boolean>>;
}) {
  if (!agents.some((kind) => steering[kind] !== undefined)) return null;
  return (
    <div className="agent-steering-legend">
      <span className="agent-steering-legend-item">
        <span className="agent-steering-swatch steers" aria-hidden="true" />
        Steers
      </span>
      <span className="agent-steering-legend-item">
        <span className="agent-steering-swatch" aria-hidden="true" />
        Queues
      </span>
    </div>
  );
}
