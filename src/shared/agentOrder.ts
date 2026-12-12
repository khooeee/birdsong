import { AGENT_KINDS, isAgentKind, type AgentKind } from "./agentKind";

/** Saved order once per known agent, then any new or missing agents in the default order. */
export function parseAgentOrder(value: unknown): AgentKind[] {
  const order: AgentKind[] = [];
  if (Array.isArray(value)) {
    for (const item of value) {
      if (isAgentKind(item) && !order.includes(item)) order.push(item);
    }
  }
  for (const kind of AGENT_KINDS) {
    if (!order.includes(kind)) order.push(kind);
  }
  return order;
}
