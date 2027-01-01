import type { Session } from "../../shared/session";
import { flatRailSessions } from "../../shared/tabNav/flatRailSessions";
import type { SessionManager } from "../sessions/SessionManager";
import { cores3SessionNote } from "./cores3SessionNote";
import { cores3Text } from "./cores3Text";

/** What the CoreS3 shows; `cores3/src/ShownSession.h` has the same fields. */
export type Cores3ShownSession = {
  title: string;
  note: string;
  attention: boolean;
  /** Counted from 1, or 0 when there are no open sessions. */
  position: number;
  count: number;
};

/** The one session the CoreS3 shows and calls. Up and Down move it through the rail, starting at the first session. */
export class Cores3Sessions {
  private selected: string | null = null;
  private position = 0;

  constructor(private readonly sessions: SessionManager) {}

  /** Runs `listener` when a session may have changed; returns an unsubscribe. */
  onChange(listener: () => void): () => void {
    return this.sessions.subscribe((channel, _payload) => {
      if (channel === "sessions:changed") listener();
    });
  }

  /** Move `by` places, from either end around to the other like ⌃Tab. */
  step(by: number): void {
    const entries = this.entries();
    const from = this.find(entries);
    if (from < 0) return;
    this.selected = entries[(((from + by) % entries.length) + entries.length) % entries.length]!.id;
  }

  shown(): Cores3ShownSession {
    const entries = this.entries();
    const at = this.find(entries);
    if (at < 0) {
      return { title: "No sessions", note: "Open a session on your Mac", attention: false, position: 0, count: 0 };
    }
    const session = entries[at]!;
    return {
      title: cores3Text(session.title) || "Untitled session",
      ...cores3SessionNote(session),
      position: at + 1,
      count: entries.length,
    };
  }

  current(): Session | undefined {
    const entries = this.entries();
    const at = this.find(entries);
    return at < 0 ? undefined : entries[at];
  }

  /** The id of the session to call. */
  async open(): Promise<string> {
    const session = this.current();
    if (!session) throw new Error("No sessions open. Start one on your Mac.");
    return session.id;
  }

  markRead(sessionId: string): void {
    this.sessions.setSessionUnread(sessionId, false);
  }

  private entries(): Session[] {
    const { pinned, unpinned } = this.sessions.list();
    return flatRailSessions(pinned, unpinned);
  }

  /** Where the shown session is. Once it closes, the one that took its place is shown. */
  private find(entries: Session[]): number {
    if (!entries.length) {
      this.selected = null;
      this.position = 0;
      return -1;
    }
    const at = this.selected === null ? -1 : entries.findIndex((entry) => entry.id === this.selected);
    this.position = at < 0 ? Math.min(this.position, entries.length - 1) : at;
    this.selected = entries[this.position]!.id;
    return this.position;
  }
}
