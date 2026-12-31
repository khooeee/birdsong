import type * as acp from "@agentclientprotocol/sdk/unstable";

/** Asks Claude or Codex to stop an async task: a background command, or a turn Claude started on its own. True if it stopped. */
export async function stopAsyncTask(connection: acp.ClientConnection, sessionId: string, taskId: string): Promise<boolean> {
  const result = await connection.agent.request("_session/async_task/stop", {
    sessionId, asyncTaskId: taskId,
  }) as { stopped?: boolean };
  return result.stopped === true;
}
