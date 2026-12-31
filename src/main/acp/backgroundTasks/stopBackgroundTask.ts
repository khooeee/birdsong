import type * as acp from "@agentclientprotocol/sdk/unstable";
import type { AgentKind } from "../../../shared/agentKind";
import { stopAsyncTask } from "../stopAsyncTask";

/** Asks the agent to stop one background task; true if it did. The agent reports the end separately. */
export async function stopBackgroundTask(
  connection: acp.ClientConnection, agent: AgentKind, sessionId: string, key: string,
): Promise<boolean> {
  if (agent !== "grok") return stopAsyncTask(connection, sessionId, key);
  const { result } = await connection.agent.request("_x.ai/task/kill", {
    sessionId, taskId: key, task_id: key,
  }) as { result?: { outcome?: string } };
  return result?.outcome === "killed";
}
