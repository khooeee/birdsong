import type { IpcCaller } from "../ipc/IpcCaller";
import { deleteSandbox } from "../agent37/deleteSandbox";
import { pinSessionInLists } from "../railLists/pinSessionInLists";
import { unpinSessionInLists } from "../railLists/unpinSessionInLists";
import { enforceSessionListMax } from "./enforceSessionListMax";
import { parseSessionTags } from "./parseSessionTags";
import { softCloseSession } from "./softCloseSession";
import { stopSending } from "./stopSending";
import type { SessionDeps } from "./SessionDeps";

/** Manage sessions in the rail. Home stays: it can't be unpinned or closed. */
export class SessionRail {
  constructor(private readonly deps: SessionDeps) {}

  /** Keep the rail under sessionListMax after it grows. */
  async trim(keepId?: string): Promise<void> {
    if (await enforceSessionListMax(this.deps, keepId)) await this.deps.persistence.persistStateFile();
  }

  pin(sessionId: string): boolean {
    const { state, persistence } = this.deps;
    const session = state.sessions.get(sessionId);
    if (!session) return false;
    state.railLists = pinSessionInLists(state.railLists, sessionId);
    state.emitSessions();
    void persistence.persist();
    return state.railLists.pinnedIds.includes(sessionId);
  }

  /** `stopAgent` says the user is done with the session, so its agent stops once it has no work left. */
  unpin(sessionId: string, { stopAgent = false }: { stopAgent?: boolean } = {}): void {
    const { state, persistence } = this.deps;
    if (!state.sessions.has(sessionId)) return;
    if (sessionId === state.homeId) throw new Error("Home stays pinned at the top.");
    state.railLists = unpinSessionInLists(state.railLists, sessionId);
    if (stopAgent) state.idleAgents.release(sessionId);
    state.emitSessions();
    void persistence.persist();
  }

  rename(sessionId: string, title: string): void {
    const { state, persistence } = this.deps;
    const session = state.sessions.get(sessionId);
    if (!session) return;
    // The user's own title is never replaced by the agent's.
    if (title !== session.title) session.autoTitle = undefined;
    session.title = title;
    state.emitSessions();
    void persistence.persist();
  }

  /** Replaces a session's tags and returns them as saved; an invalid list throws. */
  setTags(sessionId: string, value: unknown): string[] {
    const { state, persistence } = this.deps;
    const session = state.sessions.get(sessionId);
    if (!session) throw new Error("Session not found");
    const tags = parseSessionTags(value);
    session.tags = tags.length ? tags : undefined;
    state.emitSessions();
    void persistence.persist();
    return tags;
  }

  async close(sessionId: string, confirm?: IpcCaller["confirm"]): Promise<void> {
    const { state, persistence } = this.deps;
    if (!state.sessions.has(sessionId)) return;
    if (sessionId === state.homeId) throw new Error("Home can't be closed. Use Start Fresh for a new Home chat.");
    const session = state.sessions.get(sessionId)!;
    if (session.sandbox && state.switchingAgents.has(sessionId)) throw new Error("The sandbox is already closing.");
    // Claude never started here, so closing just calls off the setup.
    if (session.sandbox && !session.agentSessionId) stopSending(state, sessionId);
    if (session.sandbox) state.switchingAgents.add(sessionId);
    try {
      if (session.sandbox && !await deleteSandbox(session, confirm)) return;
      state.shells.stop(sessionId);
      await softCloseSession(this.deps, sessionId);
    } finally {
      if (session.sandbox) state.switchingAgents.delete(sessionId);
    }
    state.emitSessions();
    void persistence.persist();
  }
}
