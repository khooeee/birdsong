import * as acp from "@agentclientprotocol/sdk/unstable";
import type { AgentKind } from "../../shared/agentKind";
import type { SessionConfigOptions } from "./SessionConfigOptions";
import type { UpdateMirror } from "./UpdateMirror";

type Fork = {
  agent: AgentKind;
  connection: acp.ClientConnection | null;
  config: SessionConfigOptions;
  mirror: UpdateMirror;
};

/** Forking only allocates a session id. Codex and Claude need a resume before prompts or updates work on it. */
export async function resumeFork(
  { agent, connection, config, mirror }: Fork,
  session: { sessionId: string; cwd: string; mcpServers: acp.McpServer[] },
): Promise<void> {
  if (agent !== "codex" && agent !== "claude") return;
  if (!connection) throw new Error("Session closed while forking");
  // Claude's v1 resume sends live updates only. Codex can replay history.
  mirror.on = agent === "claude";
  const resumed: acp.ResumeSessionResponse = await connection.agent.request(acp.methods.agent.session.resume, session);
  config.note(resumed.configOptions);
}
