import { isBareEscape } from "../shortcuts/isBareEscape";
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
    if (!menu) return;
    const onPointerDown = (event: MouseEvent) => {
      if (menuRef.current?.contains(event.target as Node)) return;
      setMenu(null);
    };
    const onKey = (event: KeyboardEvent) => {
      if (isBareEscape(event)) {
        event.preventDefault();
        setMenu(null);
      }
    };
    window.addEventListener("mousedown", onPointerDown);
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("mousedown", onPointerDown);
      window.removeEventListener("keydown", onKey);
    };
  }, [menu]);

  useEffect(() => {
    const startRename = () => {
      const session = sessions.find((item) => item.id === activeTabId);
      if (!session) return;
      setMenu(null);
      setRename(session);
    };
    window.addEventListener("birdsong:rename-session", startRename);
    return () => window.removeEventListener("birdsong:rename-session", startRename);
  }, [activeTabId, sessions]);

  useEffect(() => {
    const onToggleUnread = () => {
      const session = sessions.find((item) => item.id === activeTabId);
      if (session) toggleSessionUnread(session);
    };
    window.addEventListener("birdsong:mark-unread", onToggleUnread);
    return () => window.removeEventListener("birdsong:mark-unread", onToggleUnread);
  }, [activeTabId, sessions]);

  return { menu, setMenu, rename, setRename, menuRef };
}
