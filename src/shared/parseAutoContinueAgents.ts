import { isAgentKind, type AgentKind } from "./agentKind";

const DEFAULTS: readonly AgentKind[] = ["claude", "codex", "devin", "grok", "vibe", "opencode", "pi"];

/** Agents Auto continue may switch to: the known ones in a saved list, or the defaults when none was saved. */
export function parseAutoContinueAgents(value?: unknown): AgentKind[] {
  return Array.isArray(value) ? [...new Set(value.filter(isAgentKind))] : [...DEFAULTS];
}
