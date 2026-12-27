import type { SessionListPayload } from "../birdsongEvents";
import type { SessionListDelta } from "./desktopLinkMessages";

/** Cuts the session list down to the sessions that changed since it was last sent. */
export class SessionListWriter {
  private sent = new Map<string, string>();
  private lastOrder = "";

  /** Null when nothing changed. */
  write({ pinned, unpinned, activeTabId }: SessionListPayload): SessionListDelta | null {
    const now = new Map([...pinned, ...unpinned].map((session) => [session.id, JSON.stringify(session)]));
    const changed = [...pinned, ...unpinned].filter(({ id }) => this.sent.get(id) !== now.get(id));
    const order = { pinned: pinned.map(({ id }) => id), unpinned: unpinned.map(({ id }) => id), activeTabId };
    const orderKey = JSON.stringify(order);
    if (!changed.length && orderKey === this.lastOrder) return null;
    this.sent = now;
    this.lastOrder = orderKey;
    return { ...order, changed };
  }
}
