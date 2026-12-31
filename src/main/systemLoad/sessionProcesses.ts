import type { ManagedSession } from "../sessions/ManagedSession";
import type { SessionState } from "../sessions/SessionState";

/** The processes each session started itself, by pid: its agent and its running `!` commands. */
export function sessionProcesses(state: SessionState): Map<number, ManagedSession> {
  const owners = new Map<number, ManagedSession>();
  const own = (pid: number | undefined, sessionId: string) => {
    const session = state.sessions.get(sessionId);
    if (pid === undefined || !session) return;
    // Forks can share one agent process. It counts for the one that is working.
    const owner = owners.get(pid);
    if (!owner || (owner.status !== "running" && session.status === "running")) owners.set(pid, session);
  };
  for (const [sessionId, agent] of state.agents) own(agent.pid, sessionId);
  for (const [sessionId, pid] of state.shells.pids()) own(pid, sessionId);
  return owners;
}
