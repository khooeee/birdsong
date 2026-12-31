import { randomUUID } from "node:crypto";
import type { CreateSessionInput } from "../../shared/createSessionInput";
import type { Session, SessionModelConfig } from "../../shared/session";
import { getAppSettings } from "../appSettings";
import { newSessionId } from "./newSessionId";
import { newSessionRecord } from "./newSessionRecord";
import { recordTurn } from "./recordTurn";
import { rememberAgentConfig } from "./rememberAgentConfig";
import type { SessionDeps } from "./SessionDeps";
import type { SessionView } from "./SessionView";
import { todoTurn } from "./todoTurn";

/**
 * Create as Todo: a session whose first message stays in the chat unsent, and is its title. No agent starts until
 * the next message, which takes the first one along. `views` are the windows that switch to it.
 */
export async function createTodoSession(
  deps: SessionDeps,
  input: CreateSessionInput,
  views: readonly SessionView[],
): Promise<Session> {
  const { state, persistence, agents } = deps;
  const text = input.prompt?.trim();
  if (!text) throw new Error("A todo needs a prompt.");
  const mcpServersOff = input.mcpServersOff ?? getAppSettings().lastMcpServersOff;
  const record = await newSessionRecord(input, { title: input.title ?? text, status: "idle", mcpServersOff });
  const modelConfig = await pickedConfig(deps, input, mcpServersOff);
  const session: Session = { id: newSessionId(), ...record, modelConfig };

  state.prependSession(session, input.pin === true);
  state.transcripts.set(session.id, []);
  state.hydrated.add(session.id);
  for (const view of views) view.activeTabId = session.id;
  state.emitSessions();
  const at = Date.now();
  recordTurn(state, session.id, todoTurn({
    id: randomUUID(), at, user: { id: randomUUID(), role: "user", text, at }, assistant: null, events: [],
    fileChanges: [], status: "stopped",
  }, "waiting"));
  agents.ensureWarm(input.cwd);
  await persistence.persist();
  return session;
}

/** The model, effort and speed picked in New Session, for the agent to start with later; the dialog's own agent stops. */
async function pickedConfig(
  { agents }: SessionDeps, input: CreateSessionInput, mcpServersOff: string[],
): Promise<SessionModelConfig | undefined> {
  if (input.draftId) {
    const draft = await agents.draft.prepare(input, mcpServersOff);
    const config = draft?.config.snapshot() ?? undefined;
    void draft?.dispose().catch(() => undefined);
    return config;
  }
  const { agent, modelValue, effortValue, speedValue } = input;
  const last = getAppSettings().lastAgentConfig?.[agent];
  if (modelValue === undefined && effortValue === undefined && speedValue === undefined) return last;
  // Phones send only the values; the display names are known when they match the last ones.
  const config: SessionModelConfig = {
    modelValue, effortValue, speedValue,
    model: modelValue === last?.modelValue ? last?.model : undefined,
    effort: effortValue === last?.effortValue ? last?.effort : undefined,
    speed: speedValue === last?.speedValue ? last?.speed : undefined,
    faster: speedValue === last?.speedValue ? last?.faster : undefined,
  };
  if (input.rememberConfig) rememberAgentConfig(agent, config);
  return config;
}
