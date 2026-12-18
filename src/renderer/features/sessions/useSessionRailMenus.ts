import { listenForMenuDismiss } from "../shortcuts/listenForMenuDismiss";
import { listenForWindowEvents } from "../shortcuts/listenForWindowEvents";
import { useEffect, useRef, useState } from "react";
import type { ActiveTabId } from "../../../shared/activeTabId";
import type { Session } from "../../../shared/session";
import type { MenuState } from "./railMenuState";
import { toggleSessionUnread } from "./toggleSessionUnread";

/** Context menus, rename target, and window-event wiring for the session rail. */
export function useSessionRailMenus(activeTabId: ActiveTabId, sessions: Session[]) {
  const [menu, setMenu] = useState<MenuState | null>(null);
  const [rename, setRename] = useState<Session | null>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (menu) return listenForMenuDismiss([menuRef], () => setMenu(null));
  }, [menu]);

  useEffect(() => {
    const startRename = () => {
      const session = sessions.find((item) => item.id === activeTabId);
      if (!session) return;
      setMenu(null);
      setRename(session);
    };
    const onToggleUnread = () => {
      const session = sessions.find((item) => item.id === activeTabId);
      if (session) toggleSessionUnread(session);
    };
    return listenForWindowEvents({ "birdsong:rename-session": startRename, "birdsong:mark-unread": onToggleUnread });
  }, [activeTabId, sessions]);

  return { menu, setMenu, rename, setRename, menuRef };
}
