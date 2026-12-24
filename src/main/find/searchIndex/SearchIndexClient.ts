import * as path from "node:path";
import { Worker } from "node:worker_threads";
import { searchIndexPath, sessionsDir } from "../../storage/userDataPaths";
import type { SearchIndexReply, SearchIndexRequest, SearchIndexWorkerData } from "./SearchIndexMessage";

type ResultReply = Exclude<SearchIndexReply, { type: "done" }>;
type Search = { onReply: (reply: ResultReply) => void; done: () => void };

/** The main thread's side of the search worker, which starts on first use and again if it crashed. */
export class SearchIndexClient {
  private worker: Worker | null = null;
  private readonly searches = new Map<number, Search>();
  private lastId = 0;

  catchUp({ compact }: { compact?: boolean } = {}): void {
    this.post({ type: "catchUp", compact });
  }

  /** Resolves once every match was passed to `onReply`. Aborting `signal` skips waiting for the index to catch up. */
  async search(query: string, signal: AbortSignal, onReply: Search["onReply"]): Promise<void> {
    const id = ++this.lastId;
    const stop = () => this.post({ type: "stop", id });
    const finished = new Promise<void>((done) => this.searches.set(id, { onReply, done }));
    this.post({ type: "search", id, query });
    if (signal.aborted) stop();
    else signal.addEventListener("abort", stop, { once: true });
    await finished;
    this.searches.delete(id);
    signal.removeEventListener("abort", stop);
  }

  async dispose(): Promise<void> {
    await this.worker?.terminate();
  }

  private post(request: SearchIndexRequest): void {
    this.worker ??= this.start();
    this.worker.postMessage(request);
  }

  private start(): Worker {
    const workerData: SearchIndexWorkerData = { sessionsDir: sessionsDir(), indexPath: searchIndexPath() };
    // Bundled beside the main process by forge.config.ts.
    const worker = new Worker(path.join(__dirname, "searchIndexWorker.cjs"), { workerData });
    worker.on("message", (reply: SearchIndexReply) => {
      const search = this.searches.get(reply.id);
      if (reply.type === "done") search?.done();
      else search?.onReply(reply);
    });
    worker.on("error", (error) => console.error("[find] Search worker failed:", error));
    worker.on("exit", () => {
      if (this.worker === worker) this.worker = null;
      // Searches it was running end with the matches received so far.
      for (const search of this.searches.values()) search.done();
    });
    return worker;
  }
}
