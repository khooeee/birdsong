import { useCallback, useId, useMemo, useRef, useState, type KeyboardEvent, type MouseEvent as ReactMouseEvent } from "react";
import { createPortal } from "react-dom";
import type { ActiveTabId } from "../../../shared/activeTabId";
import type { Session } from "../../../shared/session";
import type { SessionFilter } from "../../../shared/tabNav/SessionFilter";
import { sessionMatchesFilter } from "../../../shared/tabNav/sessionMatchesFilter";
import { sessionRailSections } from "../../../shared/tabNav/sessionRailSections";
import { tagsInUse } from "../../../shared/tabNav/tagsInUse";
import { RunWorkflowDialog } from "../workflows/RunWorkflowDialog";
import { railEmptyNotice } from "./railEmptyNotice";
import { ResumeInterruptedButton } from "./ResumeInterruptedButton";
import { SessionRailFilter } from "./SessionRailFilter";
import { SessionRailMenu } from "./SessionRailMenu";
import { SessionRailRow } from "./SessionRailRow";
import { SessionTagsDialog } from "./SessionTagsDialog";
import { SnoozeSessionDialog } from "./SnoozeSessionDialog";
import { useScrollActiveRailSession } from "./useScrollActiveRailSession";
import { useSessionRailMenus } from "./useSessionRailMenus";
import { useLinkSnooze } from "./useLinkSnooze";
import { useSnoozeDialog } from "./useSnoozeDialog";

const SESSION_ROW = "[data-rail-session-id]";

export interface SessionListProps {
  pinned: Session[];
  unpinned: Session[];
  activeTabId: ActiveTabId;
  historyFocusKey?: number;
  filter: SessionFilter;
  onFilter: (value: SessionFilter) => void;
  onSelect: (id: string, focus?: "prompt") => void;
  onCloseSession: (id: string) => void;
  onStop: (id: string) => void;
  onRenameSession: (id: string, title: string) => void;
  onFork: (id: string) => void;
  onPin: (id: string) => void;
  onUnpin: (id: string) => void;
}

/** Session rail sections, filter, and context menu. */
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
  const [tagging, setTagging] = useState<Session | null>(null);
  const [runningWorkflow, setRunningWorkflow] = useState<Session | null>(null);
  const sections = useMemo(() => sessionRailSections(pinned, unpinned), [pinned, unpinned]);
  const allSessions = useMemo(() => sections.flatMap((section) => section.sessions), [sections]);
  const tags = useMemo(() => tagsInUse(allSessions), [allSessions]);
  const home = allSessions.find((session) => session.home);
  const visibleHome = home && sessionMatchesFilter(home, filter, activeTabId) ? home : undefined;
  const visibleSections = useMemo(
    () => sections.map(({ title, sessions }) => ({
      title,
      sessions: sessions.filter((session) => !session.home && sessionMatchesFilter(session, filter, activeTabId)),
    })).filter((section) => section.sessions.length > 0),
    [sections, filter, activeTabId],
  );
  const emptyNotice = railEmptyNotice(filter, !!visibleHome, visibleSections.length > 0);

  const { menu, setMenu, rename, setRename, menuRef } = useSessionRailMenus(activeTabId, allSessions);
  // The rail's live copy, so Mark as Unread follows a turn that finishes while the menu is open.
  const menuSession = menu && (allSessions.find((session) => session.id === menu.session.id) ?? menu.session);
  const { snoozing, openSnooze, dismissSnooze } = useSnoozeDialog(activeTabId, allSessions);
  useLinkSnooze(activeTabId, allSessions);
  // Live too, so the tag dialog's list follows changes made while it is open.
  const taggingSession = tagging && (allSessions.find((session) => session.id === tagging.id) ?? tagging);
  const activeSection = visibleSections.find((section) => section.sessions.some((session) => session.id === activeTabId));
  useScrollActiveRailSession(scrollRef, activeTabId, activeSection?.title, historyFocusKey);

  const openSessionMenu = useCallback((e: ReactMouseEvent, session: Session) => {
    e.preventDefault();
    setMenu({ session, x: e.clientX, y: e.clientY, altKey: e.altKey });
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
      <SessionRailFilter inputRef={filterRef} value={filter} tags={tags} onChange={onFilter} onKeyDown={onNavigationKeyDown} />
      <ResumeInterruptedButton sessions={allSessions} />
      <div className="rail-sessions" ref={sessionsRef} onKeyDown={onNavigationKeyDown}>
        {visibleHome ? (
          <div className="rail-home">
            <SessionRailRow {...rowProps(visibleHome, true)} />
          </div>
        ) : null}
        <div className="rail-scroll" ref={scrollRef}>
          {visibleSections.map(({ title, sessions }) => (
            <section key={title} className="rail-session-section" aria-labelledby={`${sectionId}-${title}`}>
              <h2 className="rail-session-heading" id={`${sectionId}-${title}`}>{title}</h2>
              {sessions.map((session) => (
                <SessionRailRow key={session.id} {...rowProps(session, title === "Pinned")} />
              ))}
            </section>
          ))}
          {emptyNotice ? <div className="rail-filter-empty">{emptyNotice}</div> : null}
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
            showOpenFolder={menu.altKey}
            onRename={setRename}
            onTags={setTagging}
            onRunWorkflow={setRunningWorkflow}
            onFork={onFork}
            onPin={onPin}
            onUnpin={onUnpin}
            onSnooze={openSnooze}
            onStop={onStop}
            onClose={onCloseSession}
            onDismiss={() => setMenu(null)}
          />,
          document.body,
        )}
      {snoozing && <SnoozeSessionDialog session={snoozing} sessions={allSessions} onDismiss={dismissSnooze} />}
      {taggingSession && <SessionTagsDialog session={taggingSession} sessions={allSessions}
        onDismiss={() => setTagging(null)} />}
      {runningWorkflow && <RunWorkflowDialog session={runningWorkflow} onDismiss={() => setRunningWorkflow(null)} />}
    </div>
  );
}
