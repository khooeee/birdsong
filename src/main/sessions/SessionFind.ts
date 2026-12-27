import type { BirdsongEvents, FindEvents } from "../../shared/birdsongEvents";
import { SearchIndexClient } from "../find/searchIndex/SearchIndexClient";
import type { IpcCaller } from "../ipc/IpcCaller";
import type { SessionPersistence } from "./SessionPersistence";

type SendFindEvent = <K extends keyof FindEvents>(channel: K, payload: BirdsongEvents[K]) => void;

/** Runs uncapped history searches on the search index. A window's new search, or its Stop, cancels its previous one. */
export class SessionFind {
  private readonly index = new SearchIndexClient();
  private readonly searches = new WeakMap<IpcCaller, AbortController>();

  constructor(private readonly persistence: SessionPersistence) {}

  /** Index sessions saved since the last search in the background, so the next one has less to catch up on. */
  prepare(): void {
    this.index.catchUp();
  }

  /** Drop removed sessions from the index and shrink its file. */
  compact(): void {
    this.index.catchUp({ compact: true });
  }

  /** Start a window's search; it gets the results as find:progress / find:chunk / find:done. */
  start(query: string, searchId: number, caller: IpcCaller): { searchId: number } {
    this.stop(caller);
    const search = new AbortController();
    this.searches.set(caller, search);
    const signal = AbortSignal.any([search.signal, caller.closed]);
    void this.run(query, searchId, signal, (channel, payload) => caller.send(channel, payload));
    return { searchId };
  }

  /** Run an independent streaming search without cancelling any window's. */
  stream(query: string, signal: AbortSignal, send: SendFindEvent): Promise<void> {
    return this.run(query, 0, signal, send);
  }

  /** End a window's search early with the matches indexed so far. */
  stop(caller: IpcCaller): void {
    this.searches.get(caller)?.abort();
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
