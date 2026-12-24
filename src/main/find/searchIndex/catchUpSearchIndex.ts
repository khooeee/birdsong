import { readdirSync } from "node:fs";
import * as path from "node:path";
import { setImmediate as yieldToEventLoop } from "node:timers/promises";
import { isMissingFile } from "../../storage/isMissingFile";
import { fileStamp } from "./fileStamp";
import { readSessionFiles } from "./readSessionFiles";
import type { SearchIndex } from "./SearchIndex";
import { searchableMessages } from "./searchableMessages";

/** How long to work before letting a waiting search report progress or stop. */
const WORK_MS = 100;

/** Session folder names, newest first, so a search stopped early has the most recent sessions. */
function sessionIdsOnDisk(sessionsDir: string): string[] {
  try {
    return readdirSync(sessionsDir, { withFileTypes: true })
      .filter((entry) => entry.isDirectory())
      .map((entry) => entry.name)
      .sort()
      .reverse();
  } catch (error) {
    if (isMissingFile(error)) return [];
    throw error;
  }
}

function isSqliteError(error: unknown): boolean {
  return error instanceof Error && "code" in error && error.code === "ERR_SQLITE_ERROR";
}

/** Read every session saved since the last pass into the index, and drop those deleted from disk. */
export async function catchUpSearchIndex(
  index: SearchIndex,
  sessionsDir: string,
  onProgress: (scanned: number, total: number) => void,
): Promise<void> {
  const ids = sessionIdsOnDisk(sessionsDir);
  const indexed = index.sessions();
  let resumedAt = performance.now();
  for (const [scanned, id] of ids.entries()) {
    if (performance.now() - resumedAt > WORK_MS) {
      onProgress(scanned, ids.length);
      await yieldToEventLoop();
      resumedAt = performance.now();
    }
    const metaFile = path.join(sessionsDir, id, "meta.json");
    const transcriptFile = path.join(sessionsDir, id, "transcript.jsonl");
    // Stamps are taken before reading, so a save in between is picked up by the next pass.
    const metaStamp = fileStamp(metaFile);
    const transcriptStamp = fileStamp(transcriptFile);
    const session = indexed.get(id);
    indexed.delete(id);
    if (session?.metaStamp === metaStamp && session.transcriptStamp === transcriptStamp) continue;
    try {
      const { row, ...saved } = session ?? index.add(id);
      if (saved.transcriptStamp !== transcriptStamp) {
        index.saveMessages(row, searchableMessages(readSessionFiles.transcript(transcriptFile)), transcriptStamp);
      }
      if (saved.metaStamp !== metaStamp) index.saveDetails(row, readSessionFiles.details(metaFile), metaStamp);
    } catch (error) {
      if (isSqliteError(error)) throw error;
      // One unreadable session must not stop the others from being searched.
      console.warn(`[find] Could not index session ${id}:`, error);
    }
  }
  for (const { row } of indexed.values()) index.remove(row);
}
