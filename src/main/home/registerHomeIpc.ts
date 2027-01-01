import type { AgentKind } from "../../shared/agentKind";
import type { HostIpc } from "../ipc/HostIpc";
import type { SessionManager } from "../sessions/SessionManager";
import { checkHomeChange } from "./checkHomeChange";
import { confirmStopHome } from "./confirmStopHome";

/** Renderer → main channels for the Home session. */
export function registerHomeIpc(ipc: HostIpc, sessions: SessionManager): void {
  ipc.handle("home:open", ({ view }) => sessions.home.open(view));
  ipc.handle("home:startFresh", async (caller) => {
    if (sessions.home.current()?.status === "running" && !(await confirmStopHome(caller, "Start Fresh"))) return;
    await sessions.home.startFresh(caller.view);
  });
  ipc.handle("home:checkChange", (caller, cwd: string, agent: AgentKind) =>
    checkHomeChange(caller, sessions.home.current(), cwd, agent),
  );
}
