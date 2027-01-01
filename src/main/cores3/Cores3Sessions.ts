import type { Session } from "../../shared/session";
import { flatRailSessions } from "../../shared/tabNav/flatRailSessions";
import type { SessionManager } from "../sessions/SessionManager";
import { cores3SessionNote } from "./cores3SessionNote";
import { cores3Text } from "./cores3Text";

/** Stands for the Home session, whose id changes when it starts fresh. */
const HOME = "home";

/** `session` is missing for a Home that hasn't started. */
type Entry = { id: string; session?: Session };

/** What the CoreS3 shows; `cores3/src/ShownSession.h` has the same fields. */
export type Cores3ShownSession = {
  title: string;
  note: string;
  attention: boolean;
  /** Counted from 1. */
  position: number;
  count: number;
};

/** The one session the CoreS3 shows and calls. Up and Down move it through the rail, starting at Home. */
export class Cores3Sessions {
  private selected = HOME;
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
    this.selected = entries[(((from + by) % entries.length) + entries.length) % entries.length]!.id;
  }

  shown(): Cores3ShownSession {
    const entries = this.entries();
    const at = this.find(entries);
    const { session } = entries[at]!;
    return {
      title: session ? cores3Text(session.title) || "Untitled session" : "Home",
      ...(session ? cores3SessionNote(session) : { note: "Ready", attention: false }),
      position: at + 1,
      count: entries.length,
    };
  }

  current(): Session | undefined {
    const entries = this.entries();
    return entries[this.find(entries)]!.session;
  }

  /** The id of the session to call, starting Home if needed. */
  async open(): Promise<string> {
    const session = this.current();
    return session ? session.id : (await this.sessions.home.ensure()).id;
  }

  markRead(sessionId: string): void {
    this.sessions.setSessionUnread(sessionId, false);
  }

  /** The rail's order. Home is there while it is on, even before it starts, so the list is never empty. */
  private entries(): Entry[] {
    const { pinned, unpinned } = this.sessions.list();
    const entries: Entry[] = flatRailSessions(pinned, unpinned)
      .map((session) => ({ id: session.home ? HOME : session.id, session }));
    const missingHome = !entries.some((entry) => entry.id === HOME);
    if (missingHome && (this.sessions.getSettings().homeCwd || !entries.length)) entries.unshift({ id: HOME });
    return entries;
  }

  /** Where the shown session is. Once it closes, the one that took its place is shown. */
  private find(entries: Entry[]): number {
    const at = entries.findIndex((entry) => entry.id === this.selected);
    this.position = at < 0 ? Math.min(this.position, entries.length - 1) : at;
    this.selected = entries[this.position]!.id;
    return this.position;
  }
}
