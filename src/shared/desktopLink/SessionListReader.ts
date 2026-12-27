import type { SessionListPayload } from "../birdsongEvents";
import type { Session } from "../session";
import type { SessionListDelta } from "./desktopLinkMessages";

/** Rebuilds the session lists a `SessionListWriter` cut down. Start a new one for each connection. */
export class SessionListReader {
  private sessions = new Map<string, Session>();

  read({ pinned, unpinned, activeTabId, changed }: SessionListDelta): SessionListPayload {
    for (const session of changed) this.sessions.set(session.id, session);
    const pick = (ids: string[]) => ids.flatMap((id) => this.sessions.get(id) ?? []);
    const list = { pinned: pick(pinned), unpinned: pick(unpinned), activeTabId };
    this.sessions = new Map([...list.pinned, ...list.unpinned].map((session) => [session.id, session]));
    return list;
  }
}
