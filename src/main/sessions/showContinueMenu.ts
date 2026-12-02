import type { BrowserWindow } from "electron";
import { availableAgents } from "../acp/availableAgents";
import { showAgentMenu } from "../contextMenus/showAgentMenu";
import { continueSession } from "./continueSession";
import type { SessionManager } from "./SessionManager";

/**
 * Continue with, from a session a usage limit stopped: the other installed agents (its own is the one out of
 * quota). Picking one hands the work over in a new session that keeps the source's pin, and opens it.
 */
export async function showContinueMenu(
  sessions: SessionManager,
  win: BrowserWindow | null,
  sessionId: string,
): Promise<void> {
  const source = sessions.getSession(sessionId);
  if (!source) throw new Error("Session not found");
  const others = (await availableAgents()).filter((agent) => agent !== source.agent);
  const agent = await showAgentMenu(win, others);
  if (!agent) return;
  await continueSession(sessions, sessionId, agent, { pin: sessions.isPinned(sessionId), focus: true });
}
