import { AGENT_LABELS } from "../../shared/agentLabels";
import type { TranscriptItem, TranscriptTurn } from "../../shared/transcript";
import { AcpSession } from "../acp/session";
import { newSessionId } from "../sessions/newSessionId";
import { warmCallbacks } from "../sessions/warmCallbacks";

/**
 * Reopen the agent session Continue with moved away from, so a fork from before the switch can branch from it.
 * `turns` are the transcript up to the fork point; the caller disposes the result after forking.
 * It leaves out the session's `mcpServersOff`, which the fork inherits.
 */
export async function attachPriorAgent(
  { agent, agentSessionId }: NonNullable<TranscriptItem["handoffFrom"]>,
  cwd: string,
  turns: TranscriptTurn[],
  mcpServersOff: readonly string[] = [],
): Promise<AcpSession> {
  if (!agentSessionId) throw new Error(`${AGENT_LABELS[agent]} has no session to fork from here`);
  const acp = new AcpSession(newSessionId(), agent, cwd, warmCallbacks, { mcpServersOff: [...mcpServersOff] });
  // A session with no turns is treated as never prompted and replaced instead of reopened.
  acp.restoreTurns(turns);
  try {
    await acp.attachExisting(agentSessionId, { quiet: true });
    if (acp.sessionId !== agentSessionId) {
      throw new Error(`Could not reopen the previous ${AGENT_LABELS[agent]} session`);
    }
  } catch (error) {
    await acp.dispose();
    throw error;
  }
  return acp;
}
