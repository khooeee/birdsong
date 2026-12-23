import { AGENT_KINDS, isAgentKind, type AgentKind } from "./agentKind";

/** Agents Auto continue may switch to: the known ones in a saved list, or every agent when none was saved. */
export function parseAutoContinueAgents(value?: unknown): AgentKind[] {
  return Array.isArray(value) ? [...new Set(value.filter(isAgentKind))] : [...AGENT_KINDS];
}
