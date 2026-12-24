import { DatabaseSync } from "node:sqlite";

/** Raise this when the tables or the text they hold change; an index with another version is built again. */
const INDEX_VERSION = 1;

/**
 * `messages` holds the text as written, for the final check and the snippets. `message_trigrams` maps every
 * three-letter piece of the lowercase text to the rows holding it, and keeps no text of its own.
 */
const SCHEMA = `
  CREATE TABLE sessions (
    id INTEGER PRIMARY KEY,
    session_id TEXT NOT NULL UNIQUE,
    title TEXT,
    agent TEXT,
    meta_stamp TEXT,
    transcript_stamp TEXT
  );
  CREATE TABLE messages (
    id INTEGER PRIMARY KEY,
    session INTEGER NOT NULL,
    position INTEGER NOT NULL,
    turn_id TEXT NOT NULL,
    event_id TEXT NOT NULL,
    role TEXT NOT NULL,
    at REAL NOT NULL,
    text TEXT NOT NULL
  );
  CREATE INDEX messages_by_session ON messages (session, position);
  CREATE VIRTUAL TABLE message_trigrams USING fts5(
    text, content='', contentless_delete=1, detail=none, tokenize='trigram'
  );
  PRAGMA user_version = ${INDEX_VERSION};
`;

/** Open the search index, creating its tables in a new file. Throws when the file is damaged or from another version. */
export function openSearchIndexDatabase(file: string): DatabaseSync {
  const db = new DatabaseSync(file);
  try {
    // The index can always be built again, so it skips waiting for the disk on every change.
    db.exec("PRAGMA journal_mode = WAL; PRAGMA synchronous = NORMAL;");
    const version = Number(db.prepare("PRAGMA user_version").get()?.user_version);
    const isNew = !db.prepare("SELECT 1 FROM sqlite_master LIMIT 1").get();
    if (isNew) db.exec(`BEGIN; ${SCHEMA} COMMIT;`);
    else if (version !== INDEX_VERSION) throw new Error(`Search index is version ${version}, not ${INDEX_VERSION}`);
    return db;
  } catch (error) {
    db.close();
    throw error;
  }
}
