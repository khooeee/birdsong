import { randomUUID } from "node:crypto";
import { recordUnsentTurn } from "./recordUnsentTurn";
import { clipText } from "../../shared/clipText";
import type { CreateSessionInput } from "../../shared/createSessionInput";
import { errorMessage } from "../../shared/errorMessage";
import { sameNameSet } from "../../shared/sameNameSet";
import type { Session } from "../../shared/session";
import { getAppSettings } from "../appSettings";
import { newSessionId } from "./newSessionId";
import { newSessionRecord } from "./newSessionRecord";
import type { SessionDeps } from "./SessionDeps";
import type { SessionView } from "./SessionView";
import { setSessionStatus } from "./setSessionStatus";

/**
 * Add a new session to the rail and connect it, preferring a warm agent. `views` are the windows
 * that switch to it.
 */
export async function createSession(
  { state, persistence, agents }: SessionDeps,
  input: CreateSessionInput,
  views: readonly SessionView[],
): Promise<Session> {
  const lastOff = getAppSettings().lastMcpServersOff;
  const mcpServersOff = input.sandboxRepo !== undefined ? [] : input.mcpServersOff ?? lastOff;
  const title = input.title ?? (clipText(input.prompt ?? input.shell ?? input.workflow ?? "", 60) || "New session");
  const record = await newSessionRecord(input, { title, status: "connecting", mcpServersOff });
  const draft = record.sandbox ? null : await agents.draft.prepare(input, mcpServersOff);
  // Warm sessions leave out the last choices; other choices need their own agent session.
  const warm = record.sandbox || draft || !sameNameSet(mcpServersOff, lastOff) ? null : state.warm.take(input.agent, input.cwd);
  const id = draft?.id ?? warm?.acp.id ?? newSessionId();
  const session: Session = { id, ...record };
  state.prependSession(session, input.pin === true);
  state.transcripts.set(id, []);
  state.hydrated.add(id);
  for (const view of views) view.activeTabId = id;
  state.emitSessions();

  try {
    if (session.sandbox) await persistence.persist();
    const claimed = draft ?? (warm && (await warm.started) ? warm.acp : null);
    const acp = claimed ?? agents.openSession(session);
    state.agents.set(id, acp);
    if (claimed) claimed.adopt(agents.callbacksFor(session));
    else await acp.start();
    session.agentSessionId = acp.sessionId;
    if (claimed) setSessionStatus(state, id, "ready", null);
    else state.emitSessions();
  } catch (err) {
    setSessionStatus(state, id, "error", errorMessage(err));
    if (session.sandbox && input.prompt) {
      recordUnsentTurn(state, id, { id: randomUUID(), text: input.prompt, at: Date.now() }, errorMessage(err));
    }
  }

  if (!session.sandbox) agents.ensureWarm(input.cwd);
  void persistence.persist();
  return session;
}
