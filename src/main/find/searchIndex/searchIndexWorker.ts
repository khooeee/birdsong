import { parentPort, workerData } from "node:worker_threads";
import type { FindInSessionsHit } from "../../../shared/findInSessionsHit";
import { catchUpSearchIndex } from "./catchUpSearchIndex";
import type { SearchIndexReply, SearchIndexRequest, SearchIndexWorkerData } from "./SearchIndexMessage";
import { SearchIndexStore } from "./SearchIndexStore";

/**
 * Entry point of the search worker, bundled on its own by `forge.config.ts`. It keeps the search index up to date and
 * answers searches off the main thread, so neither waits for the other's work.
 */
const { sessionsDir, indexPath } = workerData as SearchIndexWorkerData;
const HITS_PER_REPLY = 100;

const store = new SearchIndexStore(indexPath);
/** Searches waiting for the index to catch up, and how to stop each one's wait. */
const waiting = new Map<number, () => void>();
let passes: Promise<void> = Promise.resolve();

function reply(message: SearchIndexReply): void {
  parentPort?.postMessage(message);
}

async function pass(): Promise<void> {
  // A failed pass starts over once on disk and once in memory.
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      return await catchUpSearchIndex(store.index, sessionsDir, (scanned, total) => {
        for (const id of waiting.keys()) reply({ type: "progress", id, scanned, total, matchCount: 0 });
      });
    } catch (error) {
      store.startOver(error);
    }
  }
}

/** Passes run one at a time. Each request gets its own, since the one under way may be past a session just saved. */
function catchUp(): Promise<void> {
  passes = passes.then(pass);
  return passes;
}

async function find(query: string): Promise<FindInSessionsHit[]> {
  try {
    return store.index.find(query);
  } catch (error) {
    store.startOver(error);
    await catchUp();
    return store.index.find(query);
  }
}

async function search(id: number, query: string): Promise<void> {
  const stopped = new Promise<void>((resolve) => waiting.set(id, resolve));
  await Promise.race([catchUp(), stopped]);
  waiting.delete(id);
  const hits = await find(query);
  const total = store.index.sessions().size;
  reply({ type: "progress", id, scanned: total, total, matchCount: hits.length });
  for (let i = 0; i < hits.length; i += HITS_PER_REPLY) {
    reply({ type: "hits", id, added: hits.slice(i, i + HITS_PER_REPLY) });
  }
  reply({ type: "done", id });
}

parentPort?.on("message", (request: SearchIndexRequest) => {
  if (request.type === "catchUp") {
    void catchUp().then(() => {
      if (request.compact) store.index.compact();
    }).catch((error) => console.warn("[find] Could not shrink the search index:", error));
  }
  else if (request.type === "stop") waiting.get(request.id)?.();
  else {
    void search(request.id, request.query).catch((error) => {
      console.warn("[find] Search failed:", error);
      reply({ type: "done", id: request.id });
    });
  }
});
