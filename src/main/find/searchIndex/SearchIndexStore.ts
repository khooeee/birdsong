import { rmSync } from "node:fs";
import { openSearchIndexDatabase } from "./openSearchIndexDatabase";
import { SearchIndex } from "./SearchIndex";

/**
 * The open search index. Sessions on disk stay the original, so a damaged or outdated index is replaced with an empty
 * one to fill again. If that one fails too, such as on a full disk, the index moves to memory until Birdsong restarts.
 */
export class SearchIndexStore {
  private open: SearchIndex | null = null;
  private replaced = false;

  constructor(private readonly file: string) {}

  get index(): SearchIndex {
    if (this.open) return this.open;
    try {
      this.open = new SearchIndex(openSearchIndexDatabase(this.file));
      return this.open;
    } catch (error) {
      return this.startOver(error);
    }
  }

  startOver(reason: unknown): SearchIndex {
    console.warn("[find] Building the search index again:", reason);
    this.open?.close();
    this.open = new SearchIndex(this.openEmpty());
    return this.open;
  }

  private openEmpty() {
    if (!this.replaced) {
      this.replaced = true;
      try {
        for (const suffix of ["", "-wal", "-shm"]) rmSync(this.file + suffix, { force: true });
        return openSearchIndexDatabase(this.file);
      } catch (error) {
        console.warn("[find] Keeping the search index in memory:", error);
      }
    }
    return openSearchIndexDatabase(":memory:");
  }
}
