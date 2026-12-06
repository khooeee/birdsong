import type { AgentKind } from "./agentKind";
import type { AgentUpdateResult } from "./agentUpdateResult";

/** Agent CLI updates on this computer: which are queued or running, and how each agent's last one went. */
export interface AgentUpdates {
  /** Grows with every change, across restarts too, so a client can drop older copies and spot results it missed. */
  revision: number;
  /** Agents with an update queued or running, in the order they were asked for. */
  running: AgentKind[];
  /** Each agent's latest finished update since Birdsong launched, with the revision it finished at. */
  results: (AgentUpdateResult & { revision: number })[];
}
