import { useEffect, useRef } from "react";
import type { ActiveTabId } from "../../../shared/activeTabId";
import type { RailMode } from "../../../shared/railMode";
import type { Session } from "../../../shared/session";
import type { SessionFilter } from "../../../shared/tabNav/SessionFilter";
import { neighborInOrder } from "../../../shared/tabNav/neighborInOrder";
import { isSessionSnoozed } from "../../../shared/isSessionSnoozed";
import { flatRailSessions } from "../../../shared/tabNav/flatRailSessions";
import { forkSession } from "../sessions/forkSession";
import { useSessionShortcuts } from "../sessions/useSessionShortcuts";
import { useTabHistory } from "../sessions/useTabHistory";
import { closeSessionSafely } from "../editor/closeSessionSafely";
import { inFilesMode } from "../explorer/inFilesMode";
import { railModeStore } from "../explorer/railModeStore";
import { useRailMode } from "../explorer/useRailMode";
import { toggleDetailsVisible } from "../settings/details";
import { dialogOpen } from "./dialogOpen";
import { isTextEntry } from "./isTextEntry";
import { matchesKeybinding } from "./desktopKeybindings";
import { listenForShortcutKey } from "./shortcutKeyListeners";
import { OPEN_SETTINGS_EVENT } from "../settings/openSettingsEvent";
import { requestPromptFocus } from "./paneFocus";
import { useEscapeShortcut } from "./useEscapeShortcut";
import { useFocusShortcut } from "./useFocusShortcut";
import { useSessionFocusShortcuts } from "./useSessionFocusShortcuts";
import { useVoiceShortcut } from "./useVoiceShortcut";

const focusFilter = () => window.dispatchEvent(new CustomEvent("birdsong:focus-filter"));
const openBookmarks = () => window.dispatchEvent(new CustomEvent("birdsong:open-bookmarks"));
const jumpToBottom = () => window.dispatchEvent(new CustomEvent("birdsong:jump-to-bottom"));
const chooseModel = () => window.dispatchEvent(new CustomEvent("birdsong:choose-model"));
const chooseEffort = () => window.dispatchEvent(new CustomEvent("birdsong:choose-effort"));
const openSnooze = () => window.dispatchEvent(new CustomEvent("birdsong:snooze-session"));

/** Window-level shortcuts for the workspace and active session. */
export function useAppShortcuts({
  pinned,
  unpinned,
  activeTabId,
  activeSession,
  selectTab,
  showNewSession,
  showFindInSessions,
  findOpen,
  rightRailOpen,
  shellRunning,
  sessionFilter,
  setFindOpen,
  setFindQuery,
  setShowNewSession,
  setShowFindInSessions,
  onCloseRightRail,
}: {
  pinned: Session[];
  unpinned: Session[];
  activeTabId: ActiveTabId;
  activeSession: Session | null;
  selectTab: (id: string) => void;
  showNewSession: boolean;
  showFindInSessions: boolean;
  findOpen: boolean;
  rightRailOpen: boolean;
  /** A `!` command is running in the active session. */
  shellRunning: boolean;
  sessionFilter: SessionFilter;
  setFindOpen: (open: boolean) => void;
  setFindQuery: (query: string) => void;
  setShowNewSession: (open: boolean) => void;
  setShowFindInSessions: (open: boolean) => void;
  onCloseRightRail: () => void;
}): number {
  const blocked = showNewSession || showFindInSessions;
  const findInSessionsOpen = useRef(false);
  findInSessionsOpen.current = showFindInSessions;
  const activeId = useRef(activeTabId);
  activeId.current = activeTabId;
  const blockedRef = useRef(blocked);
  blockedRef.current = blocked;
  const forkableId = useRef<string | null>(null);
  forkableId.current = activeSession?.supportsFork ? activeSession.id : null;
  const pinnedRef = useRef(pinned);
  pinnedRef.current = pinned;
  const unpinnedRef = useRef(unpinned);
  unpinnedRef.current = unpinned;
  const selectTabRef = useRef(selectTab);
  selectTabRef.current = selectTab;
  // The session ⌘1 and ⌘2 return to. Updated whenever the open session is not Home, including clicks.
  const otherSession = useRef<string | null>(null);
  if (activeTabId && !activeSession?.home) otherSession.current = activeTabId;

  const mode = useRailMode();
  const filesMode = mode === "files";
  const promptFocus = useSessionFocusShortcuts(activeTabId, blocked);
  // Not gated on an active session: from File Explorer mode Cmd+I also switches back to Sessions.
  useFocusShortcut("focusPrompt", !blocked, requestPromptFocus);
  // In File Explorer mode Cmd+P is Go to File.
  useFocusShortcut("filterSessions", !blocked && mode === "sessions", focusFilter);
  useFocusShortcut("openBookmarks", !blocked, openBookmarks);
  useFocusShortcut("snoozeSession", !blocked && !!activeSession, openSnooze);
  useFocusShortcut("jumpToBottom", !blocked && !!activeSession && mode === "sessions", jumpToBottom);
  useFocusShortcut("chooseModel", !blocked && !!activeSession && mode === "sessions", chooseModel);
  useFocusShortcut("chooseEffort", !blocked && !!activeSession && mode === "sessions", chooseEffort);
  useVoiceShortcut(blocked ? undefined : activeSession?.id);
  // Files mode keeps pin, fork (which goes back to Sessions), rename and tab history. Tab stepping stays off there: Ctrl+Tab steps files.
  useSessionShortcuts(pinned, unpinned, activeTabId, selectTab, blocked, filesMode, sessionFilter);
  useTabHistory(pinned, unpinned, activeTabId, selectTab, blocked, sessionFilter);

  useEffect(() => {
    const sessionIsHome = (id: string | null) =>
      !!id && [...pinnedRef.current, ...unpinnedRef.current].some((session) => session.id === id && session.home);
    const closeActive = () => {
      const id = activeId.current;
      if (!id || blockedRef.current || sessionIsHome(id)) return;
      void closeSessionSafely(id);
    };
    // ⌘1 shows Home in Sessions mode, ⌘2 in Files mode. Pressed again there, it returns to the previous session in that mode.
    const toggleHomeIn = (target: RailMode) => {
      if (blockedRef.current) return;
      const sessions = [...pinnedRef.current, ...unpinnedRef.current];
      const home = sessions.find((session) => session.home);
      if (home && activeId.current === home.id && railModeStore.getSnapshot() === target) {
        const back = otherSession.current;
        if (back && sessions.some((session) => session.id === back)) selectTabRef.current(back);
        return;
      }
      void window.birdsong.openHome().then((opened) => {
        if (opened) railModeStore.set(target);
      });
    };
    const toggleHome = () => toggleHomeIn("sessions");
    const toggleHomeFiles = () => toggleHomeIn("files");
    const forkActive = () => {
      const id = forkableId.current;
      if (!id || blockedRef.current) return;
      forkSession(id);
    };
    const openFind = () => {
      if (dialogOpen() || findInSessionsOpen.current) return;
      if (railModeStore.getSnapshot() === "diff") {
        window.dispatchEvent(new CustomEvent("birdsong:find-diff"));
        return;
      }
      if (inFilesMode()) {
        window.dispatchEvent(new CustomEvent("birdsong:find-in-file"));
        return;
      }
      setFindOpen(true);
    };
    const openFindSessions = () => {
      if (dialogOpen() || railModeStore.getSnapshot() !== "sessions") return;
      setFindOpen(false);
      setFindQuery("");
      setShowFindInSessions(true);
    };
    const onUsageShortcut = (event: KeyboardEvent) => {
      if (!matchesKeybinding(event, "openUsage")) return;
      if (event.defaultPrevented || event.isComposing || dialogOpen()) return;
      event.preventDefault();
      event.stopPropagation();
      if (!event.repeat) window.dispatchEvent(new CustomEvent("birdsong:open-usage"));
    };

    const onKey = (event: KeyboardEvent) => {
      if (event.defaultPrevented || event.isComposing || dialogOpen()) return;

      if (matchesKeybinding(event, "openSettings")) {
        event.preventDefault();
        if (!event.repeat) window.dispatchEvent(new CustomEvent(OPEN_SETTINGS_EVENT));
        return;
      }

      if (matchesKeybinding(event, "openHome")) {
        event.preventDefault();
        if (event.repeat) return;
        toggleHome();
        return;
      }

      if (matchesKeybinding(event, "openHomeFiles")) {
        event.preventDefault();
        if (event.repeat) return;
        toggleHomeFiles();
        return;
      }

      if (matchesKeybinding(event, "zenMode")) {
        if (event.repeat) return;
        event.preventDefault();
        toggleDetailsVisible();
        return;
      }

      // Ctrl+D moves a pinned or snoozed session to Recent. Other text fields keep forward delete.
      if (railModeStore.getSnapshot() === "sessions" && matchesKeybinding(event, "unpinEmptySession")) {
        const target = event.target;
        const inComposer = target instanceof HTMLTextAreaElement && target.closest("[data-session-composer]");
        if (!inComposer && isTextEntry(target)) return;
        const id = activeId.current;
        if (blockedRef.current || !id) return;
        event.preventDefault();
        if (event.repeat || sessionIsHome(id)) return;
        const pinnedSession = pinnedRef.current.some((session) => session.id === id);
        const snoozed = unpinnedRef.current.some((session) => session.id === id && isSessionSnoozed(session));
        if (!pinnedSession && !snoozed) return;
        const next = neighborInOrder(flatRailSessions(pinnedRef.current, unpinnedRef.current).map((s) => s.id), id);
        if (next) selectTabRef.current(next);
        void (pinnedSession ? window.birdsong.unpinSession(id) : window.birdsong.cancelSnoozeToRecent(id));
        return;
      }

      if (!inFilesMode() && matchesKeybinding(event, "closeSession")) {
        if (!activeId.current) return;
        event.preventDefault();
        if (event.repeat) return;
        closeActive();
        return;
      }

      if (matchesKeybinding(event, "forkSession")) {
        event.preventDefault();
        if (event.repeat) return;
        forkActive();
        return;
      }
      if (matchesKeybinding(event, "renameSession")) {
        event.preventDefault();
        if (event.repeat) return;
        window.dispatchEvent(new CustomEvent("birdsong:rename-session"));
        return;
      }
      // Not in File Explorer mode, where the editor keeps Cmd/Ctrl+U (undo selection).
      if (matchesKeybinding(event, "toggleUnread") && !inFilesMode()) {
        event.preventDefault();
        if (event.repeat) return;
        window.dispatchEvent(new CustomEvent("birdsong:mark-unread"));
        return;
      }

      // The rest are Sessions mode commands; File Explorer mode leaves these keys alone.
      if (railModeStore.getSnapshot() !== "sessions") return;

      if (matchesKeybinding(event, "findHistory")) {
        event.preventDefault();
        if (!event.repeat) openFindSessions();
        return;
      }
      if (matchesKeybinding(event, "find")) {
        if (findInSessionsOpen.current) return;
        event.preventDefault();
        if (!event.repeat) window.dispatchEvent(new CustomEvent("birdsong:find"));
        return;
      }
      if (matchesKeybinding(event, "newSession")) {
        event.preventDefault();
        if (!event.repeat) setShowNewSession(true);
      }
    };

    // Application menu clicks arrive as window events dispatched by preload.
    const menuCommands: Array<[string, () => void]> = [
      ["birdsong:find", openFind],
      ["birdsong:find-sessions", openFindSessions],
      ["birdsong:new-session", () => {
        if (railModeStore.getSnapshot() === "sessions") setShowNewSession(true);
      }],
      ["birdsong:fork-session", forkActive],
      ["birdsong:close-session", () => {
        if (!inFilesMode()) closeActive();
      }],
      ["birdsong:open-home", toggleHome],
      ["birdsong:home-files", toggleHomeFiles],
    ];
    for (const [name, handler] of menuCommands) window.addEventListener(name, handler);
    // In Files mode, app commands take precedence over CodeMirror's widget keymaps.
    const beforeEditor = (event: KeyboardEvent) => {
      if (!inFilesMode() || event.defaultPrevented) return;
      onKey(event);
      if (event.defaultPrevented) event.stopPropagation();
    };
    const afterTarget = (event: KeyboardEvent) => {
      if (!inFilesMode()) onKey(event);
    };
    const stopUsage = listenForShortcutKey(onUsageShortcut, true);
    const stopBeforeEditor = listenForShortcutKey(beforeEditor, true);
    const stopAfterTarget = listenForShortcutKey(afterTarget);
    return () => {
      for (const [name, handler] of menuCommands) window.removeEventListener(name, handler);
      stopUsage();
      stopBeforeEditor();
      stopAfterTarget();
    };
  }, [setFindOpen, setFindQuery, setShowFindInSessions, setShowNewSession]);

  useEscapeShortcut({
    activeSession,
    blocked,
    findOpen,
    rightRailOpen,
    shellRunning,
    setFindOpen,
    setFindQuery,
    onCloseRightRail,
  });

  return promptFocus;
}
