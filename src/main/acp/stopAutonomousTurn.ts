import type * as acp from "@agentclientprotocol/sdk/unstable";

/** Asks Claude Code to stop a turn it started on its own (an async task); true if it stopped. */
export async function stopAutonomousTurn(connection: acp.ClientConnection, sessionId: string, taskId: string): Promise<boolean> {
  const result = await connection.agent.request("_session/async_task/stop", {
    sessionId, asyncTaskId: taskId,
  }) as { stopped?: boolean };
  return result.stopped === true;
}
