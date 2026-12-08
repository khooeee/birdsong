import { errorMessage } from "../../shared/errorMessage";
import type { SessionMcpServer } from "../../shared/sessionMcpServer";
import { shellEnv } from "../shellEnv/shellEnv";
import { BIRDSONG_SERVER_NAME } from "./birdsongServerName";
import { mcpServerProblem } from "./custom/mcpServerProblem";
import { parseMcpServers } from "./custom/parseMcpServers";
import { readMcpServersFile } from "./custom/readMcpServersFile";

/** The servers a new session can turn on or off: Birdsong's own, then mcp.json's, each with why it would be left out. */
export async function listSessionMcpServers(): Promise<SessionMcpServer[]> {
  const birdsong: SessionMcpServer = { name: BIRDSONG_SERVER_NAME, problem: null };
  try {
    const { servers } = parseMcpServers(await readMcpServersFile());
    const env = await shellEnv.get();
    return [
      birdsong,
      ...servers.map((server) => ({ name: server.name, problem: mcpServerProblem(server, env)?.message ?? null })),
    ];
  } catch (error) {
    console.warn("[mcp] could not read mcp.json:", errorMessage(error));
    return [birdsong];
  }
}
