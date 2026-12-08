import { errorMessage } from "../../shared/errorMessage";
import type { SessionMcpChoices } from "../../shared/sessionMcpChoices";
import type { SessionMcpServer } from "../../shared/sessionMcpServer";
import { getAppSettings } from "../appSettings";
import { shellEnv } from "../shellEnv/shellEnv";
import { BIRDSONG_SERVER_NAME } from "./birdsongServerName";
import { mcpServerProblem } from "./custom/mcpServerProblem";
import { parseMcpServers } from "./custom/parseMcpServers";
import { readMcpServersFile } from "./custom/readMcpServersFile";

/**
 * The servers New Session can turn on or off, each with why it would be left out, and the last choices.
 * Servers gone from Settings drop out of the choices, so one added later with the same name starts on.
 */
export async function sessionMcpChoices(): Promise<SessionMcpChoices> {
  const birdsong: SessionMcpServer = { name: BIRDSONG_SERVER_NAME, problem: null };
  const lastOff = getAppSettings().lastMcpServersOff;
  try {
    const { servers } = parseMcpServers(await readMcpServersFile());
    const env = await shellEnv.get();
    const listed = [
      birdsong,
      ...servers.map((server) => ({ name: server.name, problem: mcpServerProblem(server, env)?.message ?? null })),
    ];
    return { servers: listed, off: lastOff.filter((name) => listed.some((server) => server.name === name)) };
  } catch (error) {
    console.warn("[mcp] could not read mcp.json:", errorMessage(error));
    return { servers: [birdsong], off: lastOff };
  }
}
