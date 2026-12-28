/**
 * Packages `birdsong-server` uses from `node_modules` instead of its bundle: the adapters are spawned with
 * `node <bin>`, and the SDK is an ES module loaded when needed.
 */
export const serverPackages = [
  "@anthropic-ai/claude-agent-sdk",
  "@agentclientprotocol/claude-agent-acp",
  "@agentclientprotocol/codex-acp",
  "pi-acp",
];
