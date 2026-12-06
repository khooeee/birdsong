import { readFile } from "node:fs/promises";
import { findTranscriptMessage } from "../../shared/findTranscriptMessage";
import type { MessageBookmark } from "../../shared/messageBookmark";
import { stripCursorStreamNoise } from "../../shared/cursorStreamNoise";
import { isMissingFile } from "../storage/isMissingFile";
import { sessionBookmarksPath } from "../storage/userDataPaths";
import { writeFileAtomic } from "../storage/writeFileAtomic";
import type { SessionManager } from "./SessionManager";

/** Keep bookmark edits ordered independently of transcript saves. */
export class SessionBookmarks {
  private readonly writes = new Map<string, Promise<void>>();

  constructor(private readonly sessions: Pick<SessionManager, "getSession" | "getTranscript">) {}

  async read(sessionId: string): Promise<MessageBookmark[]> {
    await this.writes.get(sessionId);
    return this.load(sessionId);
  }

  set(sessionId: string, turnId: string, eventId: string, saved: boolean): Promise<MessageBookmark[]> {
    const write = (this.writes.get(sessionId) ?? Promise.resolve()).then(async () => {
      const current = await this.load(sessionId);
      const exists = current.some((bookmark) => bookmark.turnId === turnId && bookmark.eventId === eventId);
      if (exists === saved) return current;
      const next = saved
        ? [await this.create(sessionId, turnId, eventId), ...current]
        : current.filter((bookmark) => bookmark.turnId !== turnId || bookmark.eventId !== eventId);
      await writeFileAtomic(sessionBookmarksPath(sessionId), JSON.stringify(next), 0o600);
      return next;
    });
    const settled = write.then(() => {}, () => {});
    this.writes.set(sessionId, settled);
    void settled.then(() => {
      if (this.writes.get(sessionId) === settled) this.writes.delete(sessionId);
    });
    return write;
  }

  private async load(sessionId: string): Promise<MessageBookmark[]> {
    if (!this.sessions.getSession(sessionId)) throw new Error("Session not found.");
    try {
      const bookmarks = JSON.parse(await readFile(sessionBookmarksPath(sessionId), "utf8"));
      if (!Array.isArray(bookmarks) || !bookmarks.every(isMessageBookmark)) {
        throw new Error("Invalid session bookmarks.");
      }
      return bookmarks;
    } catch (error) {
      if (isMissingFile(error)) return [];
      throw error;
    }
  }

  private async create(sessionId: string, turnId: string, eventId: string): Promise<MessageBookmark> {
    const turns = await this.sessions.getTranscript(sessionId);
    const session = this.sessions.getSession(sessionId);
    const turn = turns.find((entry) => entry.id === turnId);
    const item = findTranscriptMessage(turn, eventId);
    if (!session || !turn || !item || item.queued || (item.role !== "user" && item.role !== "assistant")) {
      throw new Error("This message is unavailable to bookmark.");
    }
    if (item.role === "assistant" && (item !== turn.assistant || turn.status === "running")) {
      throw new Error("Only finished replies can be bookmarked.");
    }
    const text = stripCursorStreamNoise(session.agent, item.text).replace(/\s+/g, " ").trim();
    return {
      turnId,
      eventId,
      role: item.role,
      at: item.at,
      preview: text.length > 180 ? `${text.slice(0, 180).trimEnd()}…` : text,
    };
  }
}

function isMessageBookmark(value: unknown): value is MessageBookmark {
  return !!value && typeof value === "object" &&
    "turnId" in value && typeof value.turnId === "string" &&
    "eventId" in value && typeof value.eventId === "string" &&
    "role" in value && (value.role === "user" || value.role === "assistant") &&
    "preview" in value && typeof value.preview === "string" &&
    "at" in value && typeof value.at === "number" && Number.isFinite(value.at);
}
