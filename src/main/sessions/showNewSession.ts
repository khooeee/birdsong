import type { CreateSessionInput } from "../../shared/createSessionInput";
import type { Session } from "../../shared/session";
import type { SessionState } from "./SessionState";
import type { SessionView } from "./SessionView";

/** Add a new session to the rail with an empty transcript. `views` are the windows that switch to it. */
export function showNewSession(
  state: SessionState, session: Session, { pin }: Pick<CreateSessionInput, "pin">, views: readonly SessionView[],
): void {
  state.prependSession(session, pin === true);
  state.transcripts.set(session.id, []);
  state.hydrated.add(session.id);
  for (const view of views) view.activeTabId = session.id;
  state.emitSessions();
}
