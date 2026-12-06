import { errorMessage } from "../../shared/errorMessage";
import { promptSession } from "./promptSession";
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
      await promptSession(deps, id, RESUME_PROMPT, false);
    } catch (error) {
      failures.push(errorMessage(error));
    }
  }));
  if (failures.length > 0) throw new Error(failures[0]);
}
