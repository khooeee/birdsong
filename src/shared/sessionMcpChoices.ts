import type { SessionMcpServer } from "./sessionMcpServer";

/** What New Session shows for MCP servers on the Mac and the phones. */
export type SessionMcpChoices = {
  /** Birdsong's own server, then the ones in Settings → MCP. */
  servers: SessionMcpServer[];
  /** The listed servers the last new session left out; the next one starts with them off. */
  off: string[];
};
