import type { DatabaseSync } from "node:sqlite";
import { isAgentKind } from "../../../shared/agentKind";
import type { FindInSessionsHit } from "../../../shared/findInSessionsHit";
import type { TranscriptRole } from "../../../shared/transcript";
import { matchSnippet } from "../matchSnippet";
import type { SearchableMessage } from "./SearchableMessage";
import { trigramQuery } from "./trigramQuery";

/** Which version of a session's files the index holds; see `fileStamp`. */
export type IndexedSession = { row: number; metaStamp: string | null; transcriptStamp: string | null };

type MessageRow = SearchableMessage & { id: number };
type FoundRow = SearchableMessage & { position: number; sessionId: string; title: string; agent: string };

const FIND = `
  SELECT m.turn_id AS turnId, m.event_id AS eventId, m.role, m.at, m.text, m.position,
    s.session_id AS sessionId, s.title, s.agent
  FROM messages m JOIN sessions s ON s.id = m.session`;

/** Saves sessions to the search index and finds text in them. */
export class SearchIndex {
  constructor(private readonly db: DatabaseSync) {}

  close(): void {
    this.db.close();
  }

  sessions(): Map<string, IndexedSession> {
    const rows = this.db.prepare(`
      SELECT session_id AS sessionId, id AS row, meta_stamp AS metaStamp, transcript_stamp AS transcriptStamp
      FROM sessions`).all() as unknown as (IndexedSession & { sessionId: string })[];
    return new Map(rows.map((row) => [row.sessionId, row]));
  }

  add(sessionId: string): IndexedSession {
    const { lastInsertRowid } = this.db.prepare("INSERT INTO sessions (session_id) VALUES (?)").run(sessionId);
    return { row: Number(lastInsertRowid), metaStamp: null, transcriptStamp: null };
  }

  /** A session without readable details stays out of search results. */
  saveDetails(row: number, details: { title: string; agent: string } | null, stamp: string): void {
    this.db.prepare("UPDATE sessions SET title = ?, agent = ?, meta_stamp = ? WHERE id = ?")
      .run(details?.title ?? null, details?.agent ?? null, stamp, row);
  }

  /** Replace a session's messages, writing only those that changed. */
  saveMessages(row: number, messages: SearchableMessage[], stamp: string): void {
    this.transaction(() => {
      const saved = this.db.prepare(`
        SELECT id, turn_id AS turnId, event_id AS eventId, role, at, text
        FROM messages WHERE session = ? ORDER BY position`).all(row) as unknown as MessageRow[];
      // Separate statements: INSERT OR REPLACE more than doubles the time of the first build.
      const add = this.db.prepare(`
        INSERT INTO messages (turn_id, event_id, role, at, text, session, position) VALUES (?, ?, ?, ?, ?, ?, ?)`);
      const update = this.db.prepare(`
        UPDATE messages SET turn_id = ?, event_id = ?, role = ?, at = ?, text = ? WHERE id = ?`);
      const addTrigrams = this.db.prepare("INSERT INTO message_trigrams (rowid, text) VALUES (?, ?)");
      const removeTrigrams = this.db.prepare("DELETE FROM message_trigrams WHERE rowid = ?");
      messages.forEach((message, position) => {
        const old = saved[position];
        if (old && isSameMessage(old, message)) return;
        const { turnId, eventId, role, at, text } = message;
        if (!old) {
          const { lastInsertRowid } = add.run(turnId, eventId, role, at, text, row, position);
          addTrigrams.run(lastInsertRowid, text.toLowerCase());
          return;
        }
        update.run(turnId, eventId, role, at, text, old.id);
        if (old.text === text) return;
        removeTrigrams.run(old.id);
        addTrigrams.run(old.id, text.toLowerCase());
      });
      this.removeMessages(saved.slice(messages.length));
      this.db.prepare("UPDATE sessions SET transcript_stamp = ? WHERE id = ?").run(stamp, row);
    });
  }

  remove(row: number): void {
    this.transaction(() => {
      this.removeMessages(this.db.prepare("SELECT id FROM messages WHERE session = ?").all(row) as { id: number }[]);
      this.db.prepare("DELETE FROM sessions WHERE id = ?").run(row);
    });
  }

  /** Give the space of removed sessions back to the disk; SQLite otherwise keeps it for later. */
  compact(): void {
    this.db.exec("INSERT INTO message_trigrams (message_trigrams) VALUES ('optimize')");
    this.db.exec("VACUUM");
    this.db.exec("PRAGMA wal_checkpoint(TRUNCATE)");
  }

  /** Every message containing `query`, ignoring case, newest first. */
  find(query: string): FindInSessionsHit[] {
    const needle = query.toLowerCase();
    const trigrams = trigramQuery(needle);
    const rows = trigrams
      ? this.db.prepare(`${FIND} WHERE m.id IN (SELECT rowid FROM message_trigrams WHERE message_trigrams MATCH ?)`)
        .iterate(trigrams)
      : this.db.prepare(FIND).iterate();
    const found: { hit: FindInSessionsHit; position: number }[] = [];
    for (const row of rows as Iterable<unknown> as Iterable<FoundRow>) {
      const { sessionId, turnId, eventId, title, agent, role, at, text, position } = row;
      // Sessions of an agent Birdsong no longer runs cannot reopen.
      if (!isAgentKind(agent) || !text.toLowerCase().includes(needle)) continue;
      const snippet = matchSnippet(text, needle);
      found.push({ position, hit: { sessionId, turnId, eventId, title, agent, role: role as TranscriptRole, snippet, at } });
    }
    return found
      .sort((a, b) => b.hit.at - a.hit.at || compareText(b.hit.sessionId, a.hit.sessionId) || a.position - b.position)
      .map(({ hit }) => hit);
  }

  private removeMessages(messages: { id: number }[]): void {
    const remove = this.db.prepare("DELETE FROM messages WHERE id = ?");
    const removeTrigrams = this.db.prepare("DELETE FROM message_trigrams WHERE rowid = ?");
    for (const { id } of messages) {
      remove.run(id);
      removeTrigrams.run(id);
    }
  }

  private transaction(work: () => void): void {
    this.db.exec("BEGIN");
    try {
      work();
      this.db.exec("COMMIT");
    } catch (error) {
      // SQLite has already rolled back after some errors, such as a full disk.
      if (this.db.isTransaction) this.db.exec("ROLLBACK");
      throw error;
    }
  }
}

function isSameMessage(a: SearchableMessage, b: SearchableMessage): boolean {
  return a.text === b.text && a.eventId === b.eventId && a.turnId === b.turnId && a.role === b.role && a.at === b.at;
}

function compareText(a: string, b: string): number {
  return a < b ? -1 : a > b ? 1 : 0;
}
