import { randomUUID } from "node:crypto";
import type { AgentKind } from "../../shared/agentKind";
import { AGENT_LABELS } from "../../shared/agentLabels";
import { availableAgents } from "../acp/availableAgents";
import { getAppSettings } from "../appSettings";
import { agentHasQuota } from "../usage/agentHasQuota";
import { continueSession } from "./continueSession";
import type { ManagedSession } from "./ManagedSession";
import { promptSession } from "./promptSession";
import type { SessionDeps } from "./SessionDeps";
import type { UnavailableAgents } from "./UnavailableAgents";
import { unansweredPrompt } from "./unansweredPrompt";

/**
 * Auto continue: move a session whose agent hit its usage limit to the first checked agent, in the saved order, that
 * can work, and have it carry on. Until one is found the session keeps any pending resume; a prompt, a stop or
 * closing the session calls this off. `waitForReset` takes over again if every agent tried failed to start.
 */
export async function autoContinue(
  deps: SessionDeps,
  session: ManagedSession,
  unavailable: UnavailableAgents,
  /** The message the limit refused, when the agent said so. */
  retryPrompt: string | undefined,
  waitForReset: (prompt: string) => void,
): Promise<void> {
  const { state } = deps;
  const attempt = randomUUID();
  session.autoContinue = attempt;
  const current = () => session.autoContinue === attempt && state.sessions.get(session.id) === session;
  // Unlike cancelling, this keeps the attempt going.
  const stop = async (sessionId: string) => {
    session.resumeAt = undefined;
    session.resumePrompt = undefined;
    await state.agents.get(sessionId)?.cancel();
  };

  const limited = session.agent;
  const reason = `${AGENT_LABELS[limited]} hit its usage limit`;
  const prompt = retryPrompt ?? unansweredPrompt(state.transcripts.get(session.id) ?? [])
    ?? `${reason}. Continue where it left off.`;
  const move = async (agent: AgentKind, why: string) => {
    await continueSession(deps, stop, session.id, agent, { focus: false, reason: why });
    return session.status !== "error";
  };

  try {
    for (const agent of await availableAgents()) {
      if (agent === limited || unavailable.has(agent)) continue;
      if (!getAppSettings().autoContinueAgents.includes(agent) || !(await agentHasQuota(agent))) continue;
      if (!current()) return;
      const started = await move(agent, reason);
      if (!current()) return;
      if (started) {
        await promptSession(deps, session.id, prompt);
        return;
      }
      unavailable.add(agent, null);
    }
    if (!current() || session.agent === limited) return;
    await move(limited, "no other agent could start");
    if (current()) waitForReset(prompt);
  } finally {
    if (session.autoContinue === attempt) session.autoContinue = undefined;
  }
}
