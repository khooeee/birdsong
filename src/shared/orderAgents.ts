import { AGENT_KINDS, type AgentKind } from "./agentKind";

/** `agents` in `order`; any agent missing from `order` follows, in the default order. */
export function orderAgents(order: readonly AgentKind[], agents: readonly AgentKind[]): AgentKind[] {
  const rank = new Map(order.map((kind, index) => [kind, index]));
  const fallback = new Map(AGENT_KINDS.map((kind, index) => [kind, index]));
  return [...agents].sort((a, b) => {
    const aRank = rank.get(a) ?? order.length + (fallback.get(a) ?? 0);
    const bRank = rank.get(b) ?? order.length + (fallback.get(b) ?? 0);
    return aRank - bRank;
  });
}
