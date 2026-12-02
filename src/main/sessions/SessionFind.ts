import type { FindHost } from "../find/runFindInSessions";
import { runFindInSessions } from "../find/runFindInSessions";
import type { SessionState } from "./SessionState";

/** Runs history searches; starting or stopping a search cancels the previous one. */
export class SessionFind {
  private generation = 0;

  constructor(private readonly state: SessionState) {}

  /** Start uncapped history search; progress arrives via find:progress / find:done. */
  start(query: string, searchId: number): { searchId: number } {
    const token = ++this.generation;
    void runFindInSessions(
      this.host((t) => t === this.generation, (channel, payload) => this.state.send(channel, payload)),
      searchId,
      token,
      query.trim(),
    );
    return { searchId };
  }

  /** Run an independent streaming search without cancelling desktop searches. */
  stream(
    query: string,
    isCurrent: () => boolean,
    send: (channel: string, payload: unknown) => void,
  ): Promise<void> {
    return runFindInSessions(this.host(isCurrent, send), 0, 0, query.trim());
  }

  stop(): void {
    this.generation += 1;
  }

  private host(
    isCurrent: (token: number) => boolean,
    send: (channel: string, payload: unknown) => void,
  ): FindHost {
    const { state } = this;
    return {
      isCurrent,
      sessionIds: () => state.sessions.keys(),
      hydratedSource: (sessionId) => {
        if (!state.hydrated.has(sessionId)) return null;
        const session = state.sessions.get(sessionId);
        if (!session) return null;
        return {
          sessionId,
          title: session.title,
          agent: session.agent,
          turns: state.transcripts.get(sessionId) ?? [],
        };
      },
      send,
    };
  }
}
