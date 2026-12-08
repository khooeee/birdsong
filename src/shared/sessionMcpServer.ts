/** An MCP server a new session can turn on or off: Birdsong's own or one from mcp.json. */
export type SessionMcpServer = {
  name: string;
  /** Why sessions leave it out even when on, such as a variable not set in the shell; null when it can connect. */
  problem: string | null;
};
