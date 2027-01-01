import { isSessionBusy } from "./isSessionBusy";
import type { SessionDeps } from "./SessionDeps";
import { startSandbox } from "./startSandbox";

/** Try Again: start the session's sandbox once more, sending the last message if Claude never got it. */
export async function retrySandbox(deps: SessionDeps, sessionId: string): Promise<void> {
  const { state, hydration } = deps;
  const session = await hydration.ensure(sessionId);
  if (!session?.sandbox || session.sandbox.deleted || state.switchingAgents.has(sessionId)) return;
  const turns = state.transcripts.get(sessionId);
  if (isSessionBusy(session, turns)) return;
  const user = turns?.at(-1)?.user;
  await startSandbox(deps, session, user?.unsent === undefined ? undefined : { text: user.text, id: user.id });
}
