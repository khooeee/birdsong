import { clipText } from "../../shared/clipText";
import type { CreateSessionInput } from "../../shared/createSessionInput";
import type { Session } from "../../shared/session";
import { newSessionId } from "./newSessionId";
import { newSessionRecord } from "./newSessionRecord";
import type { SessionDeps } from "./SessionDeps";
import type { SessionView } from "./SessionView";
import { showNewSession } from "./showNewSession";
import { startSandbox } from "./startSandbox";

/**
 * Add a session that runs Claude in its own Agent 37 sandbox. It returns at once: setup goes on in the session, which
 * then sends the first message. `views` are the windows that switch to it.
 */
export async function createSandboxSession(
  deps: SessionDeps,
  input: CreateSessionInput,
  views: readonly SessionView[],
): Promise<Session> {
  if (input.agent !== "claude" || input.shell || input.todo || input.cron || input.workflow) {
    throw new Error("Agent 37 supports Claude chat sessions only.");
  }
  const title = input.title ?? (clipText(input.prompt ?? "", 60) || "New session");
  const record = await newSessionRecord(input, { title, status: "connecting", mcpServersOff: [] });
  const session: Session = { id: newSessionId(), ...record };
  showNewSession(deps.state, session, input, views);
  await deps.persistence.persist();
  void startSandbox(deps, session, input.prompt ? { text: input.prompt } : undefined).catch(console.error);
  return session;
}
