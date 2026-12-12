import { realpath } from "node:fs/promises";
import path from "node:path";
import { clipText } from "../../shared/clipText";
import type { CreateSessionInput } from "../../shared/createSessionInput";
import { errorMessage } from "../../shared/errorMessage";
import { sameNameSet } from "../../shared/sameNameSet";
import type { Session } from "../../shared/session";
import { getAppSettings } from "../appSettings";
import { newSessionId } from "./newSessionId";
import type { SessionDeps } from "./SessionDeps";
import { setSessionStatus } from "./setSessionStatus";

/**
 * Add a new session to the rail and connect it, preferring a warm agent. A `home` session becomes Home
 * before the rail first shows it, and leaves the warm agents in the folder new sessions use.
 */
export async function createSession(
  { state, persistence, agents }: SessionDeps,
  input: CreateSessionInput,
  focus: boolean,
  home = false,
): Promise<Session> {
  const cwd = input.cwd;
  const root = cwd ? await realpath(cwd).catch(() => path.resolve(cwd)) : null;
  const workingFolders = root ? [{ id: "session", path: root.split(path.sep).join("/") }] : [];
  const lastOff = getAppSettings().lastMcpServersOff;
  const mcpServersOff = input.mcpServersOff ?? lastOff;
  const draft = input.draftId ? agents.draft.claim(input.draftId, input.agent, input.cwd, mcpServersOff) : null;
  // Warm sessions leave out the last choices; other choices need their own agent session.
  const warm = draft || !sameNameSet(mcpServersOff, lastOff) ? null : state.warm.take(input.agent, input.cwd);
  const id = draft?.id ?? warm?.acp.id ?? newSessionId();
  const title = input.title ?? (clipText(input.prompt ?? input.shell ?? input.workflow ?? "", 60) || "New session");
  const session: Session = {
    id,
    title,
    agent: input.agent,
    cwd: input.cwd,
    workingFolders,
    agentSessionId: null,
    status: "connecting",
    error: null,
    createdAt: Date.now(),
    cron: input.cron || undefined,
    autoTitle: input.autoTitle || undefined,
    mcpServersOff: mcpServersOff.length ? [...mcpServersOff] : undefined,
    tags: input.tags?.length ? input.tags : undefined,
  };
  if (home) state.homeId = id;
  state.prependSession(session, input.pin === true);
  state.transcripts.set(id, []);
  state.hydrated.add(id);
  if (focus) state.activeTabId = id;
  state.emitSessions();

  try {
    const claimed = draft ?? (warm && (await warm.started) ? warm.acp : null);
    const acp = claimed ?? agents.openSession(session);
    state.agents.set(id, acp);
    if (claimed) claimed.adopt(agents.callbacksFor(session));
    else await acp.start();
    session.agentSessionId = acp.sessionId;
    if (input.plan !== undefined && input.plan !== acp.config.planning.active) {
      await acp.setPlanningMode(input.plan);
    }
    if (claimed) setSessionStatus(state, id, "ready", null);
    else state.emitSessions();
  } catch (err) {
    setSessionStatus(state, id, "error", errorMessage(err));
  }

  if (!home) agents.ensureWarm(input.cwd);
  void persistence.persist();
  return session;
}
