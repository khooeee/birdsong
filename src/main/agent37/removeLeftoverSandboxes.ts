import type { SessionDeps } from "../sessions/SessionDeps";
import { Agent37 } from "./Agent37";
import { sandboxKeys } from "./sandboxKeys";

/** Delete sandboxes whose setup was cut short by quitting. Their sessions stay, ready to try again. */
export async function removeLeftoverSandboxes({ state, persistence }: SessionDeps): Promise<void> {
  for (const { sandbox } of state.sessions.values()) {
    const id = sandbox?.setup && sandbox.id;
    if (!id) continue;
    await new Agent37(await sandboxKeys.read("api")).remove(id);
    // Trying again meanwhile gives the session a new one.
    if (sandbox.id === id) Object.assign(sandbox, { id: undefined, setup: "creating" });
    persistence.queuePersist();
  }
}
