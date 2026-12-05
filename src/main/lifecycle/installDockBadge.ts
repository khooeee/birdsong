import { app } from "electron";
import type { SessionListPayload } from "../../shared/birdsongApi";
import { unreadCount } from "../../shared/unreadCount";
import type { SessionManager } from "../sessions/SessionManager";

/** Shows the unread session count on the Dock icon, the same count the phones' icons get; 0 clears it. */
export function installDockBadge(sessions: SessionManager): void {
  let shown: number | null = null;
  const show = (list: SessionListPayload) => {
    const count = unreadCount(list);
    if (count === shown) return;
    shown = count;
    app.setBadgeCount(count);
  };
  show(sessions.list());
  sessions.subscribe((channel, payload) => {
    if (channel === "sessions:changed") show(payload as SessionListPayload);
  });
}
