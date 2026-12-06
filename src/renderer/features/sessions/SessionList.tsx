import { useCallback, useId, useMemo, useRef, useState, type KeyboardEvent, type MouseEvent as ReactMouseEvent } from "react";
import { createPortal } from "react-dom";
import type { ActiveTabId } from "../../../shared/activeTabId";
import type { Session } from "../../../shared/session";
import { sessionMatchesFilter } from "../../../shared/tabNav/sessionMatchesFilter";
import { flatRailSessions } from "./flatRailSessions";
import { SessionRailFilter } from "./SessionRailFilter";
import { SessionRailMenu } from "./SessionRailMenu";
import { SessionRailRow } from "./SessionRailRow";
import { SnoozeSessionDialog } from "./SnoozeSessionDialog";
import { useScrollActiveRailSession } from "./useScrollActiveRailSession";
import { useSessionRailMenus } from "./useSessionRailMenus";

const SESSION_ROW = "[data-rail-session-id]";

export interface SessionListProps {
  pinned: Session[];
  unpinned: Session[];
  activeTabId: ActiveTabId;
  historyFocusKey?: number;
  filter: string;
  onFilter: (value: string) => void;
  onSelect: (id: string, focus?: "prompt") => void;
  onCloseSession: (id: string) => void;
  onStop: (id: string) => void;
  onRenameSession: (id: string, title: string) => void;
  onFork: (id: string) => void;
  onPin: (id: string) => void;
  onUnpin: (id: string) => void;
}

/** Filter, and the Pinned and Recent session sections with their context menu. */
export function SessionList({
  pinned,
  unpinned,
  activeTabId,
  historyFocusKey,
  filter,
  onFilter,
  onSelect,
  onCloseSession,
  onStop,
  onRenameSession,
  onFork,
  onPin,
  onUnpin,
}: SessionListProps) {
  const sectionId = useId();
  const filterRef = useRef<HTMLInputElement>(null);
  const sessionsRef = useRef<HTMLDivElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const [keyboardSelection, setKeyboardSelection] = useState<string | null>(null);
  const [snoozing, setSnoozing] = useState<Session | null>(null);
  const allSessions = useMemo(() => flatRailSessions(pinned, unpinned), [pinned, unpinned]);
  const home = useMemo(
    () => pinned.find((session) => session.home) ?? unpinned.find((session) => session.home),
    [pinned, unpinned],
  );
  const visibleHome = home && sessionMatchesFilter(home, filter) ? home : undefined;
  const filteredPinned = useMemo(
    () => pinned.filter((session) => !session.home && sessionMatchesFilter(session, filter)),
    [pinned, filter],
  );
  const filteredUnpinned = useMemo(
    () => unpinned.filter((session) => !session.home && sessionMatchesFilter(session, filter)),
    [unpinned, filter],
  );
  const filterActive = filter.trim().length > 0;
  const noMatches = filterActive && !visibleHome && filteredPinned.length === 0 && filteredUnpinned.length === 0;

  const { menu, setMenu, rename, setRename, menuRef } = useSessionRailMenus(activeTabId, allSessions);
  // The rail's live copy, so Mark as Unread follows a turn that finishes while the menu is open.
  const menuSession = menu && (allSessions.find((session) => session.id === menu.session.id) ?? menu.session);
  const activePinned = pinned.some((session) => session.id === activeTabId);
  useScrollActiveRailSession(scrollRef, activeTabId, activePinned, historyFocusKey);

  const openSessionMenu = useCallback((e: ReactMouseEvent, session: Session) => {
    e.preventDefault();
    setMenu({ session, x: e.clientX, y: e.clientY });
  }, [setMenu]);

  const selectWithKeyboard = (row: HTMLElement) => {
    const id = row.dataset.railSessionId;
    if (!id) return;
    if (id === activeTabId) {
      setKeyboardSelection(null);
      onSelect(id, "prompt");
      return;
    }
    setKeyboardSelection(id);
    onSelect(id);
  };

  const onNavigationKeyDown = (event: KeyboardEvent<HTMLElement>) => {
    if (event.defaultPrevented || event.nativeEvent.isComposing ||
        event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;

    const target = event.target;
    if (!(target instanceof HTMLElement)) return;
    const fromFilter = target === filterRef.current;
    if (fromFilter && event.repeat) return;
    if (!fromFilter && !target.matches(SESSION_ROW)) return;

    if (!fromFilter && (event.key === "Enter" || event.key === " ")) {
      event.preventDefault();
      if (!event.repeat) selectWithKeyboard(target);
      return;
    }

    const enterFromFilter = fromFilter && event.key === "Enter";
    if (!enterFromFilter && event.key !== "ArrowDown" && event.key !== "ArrowUp") return;

    const list = sessionsRef.current;
    if (!list) return;
    const rows = Array.from(list.querySelectorAll<HTMLElement>(SESSION_ROW));

    if (enterFromFilter) {
      if (rows.length !== 1) return;
      event.preventDefault();
      selectWithKeyboard(rows[0]);
      return;
    }

    const down = event.key === "ArrowDown";
    const index = rows.indexOf(target);
    if (!fromFilter && !down && index <= 0) {
      event.preventDefault();
      filterRef.current?.focus();
      return;
    }
    if (rows.length === 0) return;

    event.preventDefault();
    const next = index < 0 ? rows.at(down ? 0 : -1) : rows[index + (down ? 1 : -1)];
    next?.focus({ preventScroll: true });
    next?.scrollIntoView({ block: "nearest" });
  };

  const rowProps = (session: Session, isPinned: boolean) => ({
    session,
    isPinned,
    active: activeTabId === session.id,
    renaming: rename?.id === session.id,
    setRename,
    onSelect,
    onRenameSession,
    onPin,
    onUnpin,
    onOpenSessionMenu: openSessionMenu,
  });

  return (
    <div
      className="rail-session-list"
      data-keyboard-selected-session={keyboardSelection ?? undefined}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) setKeyboardSelection(null);
      }}
      onPointerDownCapture={() => setKeyboardSelection(null)}
    >
      <SessionRailFilter inputRef={filterRef} value={filter} onChange={onFilter} onKeyDown={onNavigationKeyDown} />
      <div className="rail-sessions" ref={sessionsRef} onKeyDown={onNavigationKeyDown}>
        {visibleHome ? (
          <div className="rail-home">
            <SessionRailRow {...rowProps(visibleHome, true)} />
          </div>
        ) : null}
        <div className="rail-scroll" ref={scrollRef}>
          {filteredPinned.length > 0 && (
            <section className="rail-session-section" aria-labelledby={`${sectionId}-pinned`}>
              <h2 className="rail-session-heading" id={`${sectionId}-pinned`}>Pinned</h2>
              {filteredPinned.map((session) => (
                <SessionRailRow key={session.id} {...rowProps(session, true)} />
              ))}
            </section>
          )}
          {filteredUnpinned.length > 0 && (
            <section className="rail-session-section" aria-labelledby={`${sectionId}-recent`}>
              <h2 className="rail-session-heading" id={`${sectionId}-recent`}>Recent</h2>
              {filteredUnpinned.map((session) => (
                <SessionRailRow key={session.id} {...rowProps(session, false)} />
              ))}
            </section>
          )}
          {noMatches ? <div className="rail-filter-empty">No matching tabs</div> : null}
        </div>
        <div className="rail-fade" aria-hidden="true" />
      </div>
      {menu && menuSession &&
        createPortal(
          <SessionRailMenu
            menuRef={menuRef}
            session={menuSession}
            pinned={pinned.some((session) => session.id === menuSession.id)}
            x={menu.x}
            y={menu.y}
            onRename={setRename}
            onFork={onFork}
            onPin={onPin}
            onUnpin={onUnpin}
            onSnooze={setSnoozing}
            onStop={onStop}
            onClose={onCloseSession}
            onDismiss={() => setMenu(null)}
          />,
          document.body,
        )}
      {snoozing && <SnoozeSessionDialog session={snoozing} onDismiss={() => setSnoozing(null)} />}
    </div>
  );
}
