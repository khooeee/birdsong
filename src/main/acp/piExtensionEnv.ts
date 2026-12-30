import { join } from "node:path";
import type * as acp from "@agentclientprotocol/sdk/unstable";
import type { AgentKind } from "../../shared/agentKind";
import { currentPlatform } from "../platform/currentPlatform";
import { shellEnv } from "../shellEnv/shellEnv";

/**
 * Runs Pi through a wrapper that loads Birdsong's Pi extensions. One registers `mcpServers`, which pi-acp accepts but
 * never hands to Pi, from `PI_ACP_MCP_SERVERS`; each Pi session has its own pi-acp process. The other writes the
 * session's title. See docs/pi-mcp-servers.md.
 */
export function piExtensionEnv(agent: AgentKind, mcpServers: acp.McpServer[]): Record<string, string> {
  if (agent !== "pi") return {};
  return {
    PI_ACP_PI_COMMAND: join(currentPlatform.get().assetsDir, "pi-mcp", "pi-with-mcp.sh"),
    // The wrapper still runs the user's own Pi command.
    BIRDSONG_PI_COMMAND: shellEnv.current().PI_ACP_PI_COMMAND || "pi",
    PI_ACP_MCP_SERVERS: JSON.stringify(mcpServers),
  };
}
