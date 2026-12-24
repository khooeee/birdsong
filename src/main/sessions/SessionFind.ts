import type { FindEvents } from "../../shared/birdsongEvents";
import { SearchIndexClient } from "../find/searchIndex/SearchIndexClient";
import type { SessionEventListener } from "./SessionEventListener";
import type { SessionPersistence } from "./SessionPersistence";
import type { SessionState } from "./SessionState";

type SendFindEvent = SessionEventListener<keyof FindEvents>;

/** Runs uncapped history searches on the search index; starting or stopping a desktop search cancels the previous one. */
export class SessionFind {
  private readonly index = new SearchIndexClient();
  private desktopSearch: AbortController | null = null;

  constructor(
    private readonly state: SessionState,
    private readonly persistence: SessionPersistence,
  ) {}

  /** Index sessions saved since the last search in the background, so the next one has less to catch up on. */
  prepare(): void {
    this.index.catchUp();
  }

  /** Drop removed sessions from the index and shrink its file. */
  compact(): void {
    this.index.catchUp({ compact: true });
  }

  /** Start a desktop search; results arrive via find:progress / find:chunk / find:done. */
  start(query: string, searchId: number): { searchId: number } {
    this.stop();
    this.desktopSearch = new AbortController();
    void this.run(query, searchId, this.desktopSearch.signal, this.state.send);
    return { searchId };
  }

  /** Run an independent streaming search without cancelling desktop searches. */
  stream(query: string, signal: AbortSignal, send: SendFindEvent): Promise<void> {
    return this.run(query, 0, signal, send);
  }

  /** End the desktop search early with the matches indexed so far. */
  stop(): void {
    this.desktopSearch?.abort();
  }

  dispose(): Promise<void> {
    return this.index.dispose();
  }

  private async run(query: string, searchId: number, signal: AbortSignal, send: SendFindEvent): Promise<void> {
    const needle = query.trim();
    if (needle) {
      // The index reads sessions from disk. If saving fails, still search what was saved before.
      await this.persistence.persistUnsaved().catch(console.error);
      await this.index.search(needle, signal, (reply) => {
        if (reply.type === "hits") send("find:chunk", { searchId, added: reply.added });
        else {
          const { scanned, total, matchCount } = reply;
          send("find:progress", { searchId, scanned, total, matchCount });
        }
      });
    }
    send("find:done", { searchId, stopped: signal.aborted });
  }
}
