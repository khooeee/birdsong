import type { AgentKind } from "../../shared/agentKind";

/** npm packages of the ACP adapters Birdsong bundles, for agents whose CLI does not speak ACP itself. */
export const ACP_ADAPTER_PACKAGES = {
  claude: "@agentclientprotocol/claude-agent-acp",
  codex: "@agentclientprotocol/codex-acp",
  pi: "pi-acp",
} as const satisfies Partial<Record<AgentKind, string>>;
