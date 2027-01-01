import { errorMessage } from "../../shared/errorMessage";
import { promptSession } from "./promptSession";
import { retrySandbox } from "./retrySandbox";
import type { SessionDeps } from "./SessionDeps";

const RESUME_PROMPT = "resume";

/** Send `resume` to every session interrupted by quitting. */
export async function resumeInterruptedSessions(deps: SessionDeps): Promise<void> {
  const { state } = deps;
  const ids = [...state.railLists.pinnedIds, ...state.railLists.unpinnedIds]
    .filter((id) => state.sessions.get(id)?.interrupted);
  const failures: string[] = [];
  await Promise.all(ids.map(async (id) => {
    try {
      const session = state.sessions.get(id);
      // Quitting cut the sandbox's setup short, so Claude has nothing to resume yet.
      if (session?.sandbox && !session.agentSessionId) await retrySandbox(deps, id);
      else await promptSession(deps, id, RESUME_PROMPT);
    } catch (error) {
      failures.push(errorMessage(error));
    }
  }));
  if (failures.length > 0) throw new Error(failures[0]);
}
