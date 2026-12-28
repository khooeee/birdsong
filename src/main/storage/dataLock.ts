import { mkdirSync } from "node:fs";
import { join } from "node:path";
import type { DatabaseSync } from "node:sqlite";

const SQLITE_BUSY = 5;
/** A Birdsong that is just quitting still holds the lock for a moment. */
const WAIT_MS = 2_000;

let held: DatabaseSync | null = null;

/**
 * Lets one program at a time use the data folder, since the desktop app and `birdsong-server` share it. The lock is
 * SQLite's on an empty database: the OS drops it when the process ends, even in a crash, so it never goes stale.
 */
export const dataLock = {
  /** False when another Birdsong on this computer holds it. */
  take(dataDir: string): boolean {
    if (held) return true;
    const { DatabaseSync } = process.getBuiltinModule("node:sqlite");
    mkdirSync(dataDir, { recursive: true });
    const database = new DatabaseSync(join(dataDir, "in-use.db"));
    try {
      database.exec(`PRAGMA busy_timeout = ${WAIT_MS}`);
      database.exec("BEGIN EXCLUSIVE");
    } catch (error) {
      database.close();
      if ((error as { errcode?: number }).errcode === SQLITE_BUSY) return false;
      throw error;
    }
    held = database;
    return true;
  },
};
