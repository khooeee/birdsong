import { useEffect, useRef } from "react";
import type { ActiveTabId } from "../../../shared/activeTabId";
import type { RailMode } from "../../../shared/railMode";
import type { Session } from "../../../shared/session";
import { isComposerDraftEmpty } from "../chat/isComposerDraftEmpty";
import { forkSession } from "../sessions/forkSession";
import { useSessionShortcuts } from "../sessions/useSessionShortcuts";
import { useTabHistory } from "../sessions/useTabHistory";
import { closeSessionSafely } from "../editor/closeSessionSafely";
import { inFilesMode } from "../explorer/inFilesMode";
import { railModeStore } from "../explorer/railModeStore";
import { useRailMode } from "../explorer/useRailMode";
import { toggleDetailsVisible } from "../settings/details";
import { ctrlOnlyKey } from "./ctrlOnlyKey";
import { dialogOpen } from "./dialogOpen";
import { modKey } from "./modKey";
import { requestPromptFocus } from "./paneFocus";
import { useEscapeShortcut } from "./useEscapeShortcut";
import { useFocusShortcut } from "./useFocusShortcut";
import { useSessionFocusShortcuts } from "./useSessionFocusShortcuts";

const focusFilter = () => window.dispatchEvent(new CustomEvent("birdsong:focus-filter"));

/** Window-level shortcuts: find, usage, sessions, pin, focus, rename, mark unread, fork, stop, close, zen, Escape. */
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
  sessionFilter: string;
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
  useFocusShortcut("i", !blocked, requestPromptFocus);
  // In File Explorer mode Cmd+P is Go to File.
  useFocusShortcut("p", !blocked && mode === "sessions", focusFilter);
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
      if (!modKey(event, "u", true)) return;
      if (event.defaultPrevented || event.isComposing || dialogOpen()) return;
      event.preventDefault();
      event.stopPropagation();
      if (!event.repeat) window.dispatchEvent(new CustomEvent("birdsong:open-usage"));
    };

    const onKey = (event: KeyboardEvent) => {
      if (event.defaultPrevented || event.isComposing || dialogOpen()) return;

      if (modKey(event, "1")) {
        event.preventDefault();
        if (event.repeat) return;
        toggleHome();
        return;
      }

      if (modKey(event, "2")) {
        event.preventDefault();
        if (event.repeat) return;
        toggleHomeFiles();
        return;
      }

      if (modKey(event, "/")) {
        if (event.repeat) return;
        event.preventDefault();
        toggleDetailsVisible();
        return;
      }

      // Ctrl+D closes a chat session on empty draft (not from File Explorer mode, where the chat is hidden).
      if (ctrlOnlyKey(event, "d")) {
        if (dialogOpen() || blockedRef.current || railModeStore.getSnapshot() !== "sessions") return;
        if (!activeId.current) return;
        if (!isComposerDraftEmpty(activeId.current)) return;
        event.preventDefault();
        closeActive();
        return;
      }

      if (modKey(event, "w")) {
        if (!activeId.current) return;
        event.preventDefault();
        if (event.repeat) return;
        closeActive();
        return;
      }

      if (modKey(event, "n", true)) {
        event.preventDefault();
        if (event.repeat) return;
        forkActive();
        return;
      }
      if (modKey(event, "r")) {
        event.preventDefault();
        if (event.repeat) return;
        window.dispatchEvent(new CustomEvent("birdsong:rename-session"));
        return;
      }
      // Not in File Explorer mode, where the editor keeps Cmd/Ctrl+U (undo selection).
      if (modKey(event, "u") && !inFilesMode()) {
        event.preventDefault();
        if (event.repeat) return;
        window.dispatchEvent(new CustomEvent("birdsong:mark-unread"));
        return;
      }

      // The rest are Sessions mode commands; File Explorer mode leaves these keys alone.
      if (railModeStore.getSnapshot() !== "sessions") return;

      if (modKey(event, "f", true)) {
        event.preventDefault();
        openFindSessions();
        return;
      }
      if (modKey(event, "f")) {
        if (findInSessionsOpen.current) return;
        event.preventDefault();
        setFindOpen(true);
        return;
      }
      if (modKey(event, "n")) {
        event.preventDefault();
        setShowNewSession(true);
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
    window.addEventListener("keydown", onUsageShortcut, true);
    window.addEventListener("keydown", onKey);
    return () => {
      for (const [name, handler] of menuCommands) window.removeEventListener(name, handler);
      window.removeEventListener("keydown", onUsageShortcut, true);
      window.removeEventListener("keydown", onKey);
    };
  }, [setFindOpen, setFindQuery, setShowFindInSessions, setShowNewSession]);

  useEscapeShortcut({
    activeSession,
    blocked,
    findOpen,
    rightRailOpen,
    setFindOpen,
    setFindQuery,
    onCloseRightRail,
  });

  return promptFocus;
}
