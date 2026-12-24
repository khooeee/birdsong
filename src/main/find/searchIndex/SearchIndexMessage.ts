import type { FindInSessionsHit } from "../../../shared/findInSessionsHit";

/** Paths the worker needs; it cannot ask Electron for them. */
export type SearchIndexWorkerData = { sessionsDir: string; indexPath: string };

/** Main to worker. `compact` also shrinks the index file after catching up. `stop` ends a search early with the matches indexed so far. */
export type SearchIndexRequest =
  | { type: "catchUp"; compact?: boolean }
  | { type: "search"; id: number; query: string }
  | { type: "stop"; id: number };

/** Worker to main, answering the search with the same id. */
export type SearchIndexReply =
  | { type: "progress"; id: number; scanned: number; total: number; matchCount: number }
  | { type: "hits"; id: number; added: FindInSessionsHit[] }
  | { type: "done"; id: number };
