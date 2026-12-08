import type * as acp from "@agentclientprotocol/sdk/unstable";
import type { AgentKind } from "../../shared/agentKind";
import { birdsongMcpServers } from "./birdsongMcpServers";
import { customMcpServers } from "./custom/customMcpServers";

/** The MCP servers a session gets: Birdsong's own, then the user's, minus the ones it turned `off`. */
export async function sessionMcpServers(
  sessionId: string,
  agent: AgentKind,
  off: readonly string[],
): Promise<acp.McpServer[]> {
  const [birdsong, custom] = await Promise.all([birdsongMcpServers(sessionId), customMcpServers(agent)]);
  return [...birdsong, ...custom].filter((server) => !off.includes(server.name));
}
