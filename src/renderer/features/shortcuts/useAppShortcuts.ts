import { useEffect, useRef } from "react";
import type { SessionFilter } from "../../../shared/tabNav/SessionFilter";
import { closeSessionSafely } from "../editor/closeSessionSafely";
import { inFilesMode } from "../explorer/inFilesMode";
import { railModeStore } from "../explorer/railModeStore";
import { useRailMode } from "../explorer/useRailMode";
import { forkSession } from "../sessions/forkSession";
import { useSessionShortcuts } from "../sessions/useSessionShortcuts";
import { useTabHistory } from "../sessions/useTabHistory";
import { toggleDetailsVisible } from "../settings/details";
import { matchesKeybinding } from "./desktopKeybindings";
import { dialogOpen } from "./dialogOpen";
import { isTextEntry } from "./isTextEntry";
import { listenForWindowEvents } from "./listenForWindowEvents";
import { moveSessionToRecent } from "./moveSessionToRecent";
import { requestPromptFocus } from "./paneFocus";
import { runKeyCommand, type KeyCommand } from "./runKeyCommand";
import { sendWindowEvent } from "./sendWindowEvent";
import { listenForShortcutKey } from "./shortcutKeyListeners";
import { useEscapeShortcut } from "./useEscapeShortcut";
import { useFocusShortcut } from "./useFocusShortcut";
import { useHomeToggle } from "./useHomeToggle";
import { useSessionFocusShortcuts } from "./useSessionFocusShortcuts";
import { useVoiceShortcut } from "./useVoiceShortcut";
import type { Workspace } from "./Workspace";

const focusFilter = () => sendWindowEvent("birdsong:focus-filter");
const openBookmarks = () => sendWindowEvent("birdsong:open-bookmarks");
const jumpToBottom = () => sendWindowEvent("birdsong:jump-to-bottom");
const chooseModel = () => sendWindowEvent("birdsong:choose-model");
const chooseEffort = () => sendWindowEvent("birdsong:choose-effort");
const openSnooze = () => sendWindowEvent("birdsong:snooze-session");

const inSessionsMode = () => railModeStore.getSnapshot() === "sessions";
const inComposer = (target: EventTarget | null) =>
  target instanceof HTMLTextAreaElement && !!target.closest("[data-session-composer]");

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
}: Omit<Workspace, "blocked"> & {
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
  const workspace: Workspace = { pinned, unpinned, activeTabId, activeSession, selectTab, blocked };
  const latest = useRef({ ...workspace, showFindInSessions });
  latest.current = { ...workspace, showFindInSessions };

  const mode = useRailMode();
  const filesMode = mode === "files";
  const toggleHome = useHomeToggle(workspace);
  const promptFocus = useSessionFocusShortcuts(activeTabId, blocked);
  // Not gated on an active session: from File Explorer mode Cmd+I also switches back to Sessions.
  useFocusShortcut("focusPrompt", !blocked, requestPromptFocus);
  // In File Explorer mode Cmd+P is Go to File.
  useFocusShortcut("filterSessions", !blocked && mode === "sessions", focusFilter);
  useFocusShortcut("openBookmarks", !blocked, openBookmarks);
  useFocusShortcut("snoozeSession", !blocked && !!activeSession, openSnooze);
  const transcriptShown = !blocked && !!activeSession && mode === "sessions";
  useFocusShortcut("jumpToBottom", transcriptShown, jumpToBottom);
  useFocusShortcut("chooseModel", transcriptShown, chooseModel);
  useFocusShortcut("chooseEffort", transcriptShown, chooseEffort);
  useVoiceShortcut(blocked ? undefined : activeSession?.id);
  // Files mode keeps pin, fork (which goes back to Sessions), rename and tab history. Tab stepping stays off there: Ctrl+Tab steps files.
  useSessionShortcuts(pinned, unpinned, activeTabId, selectTab, blocked, filesMode, sessionFilter);
  useTabHistory(pinned, unpinned, activeTabId, selectTab, blocked, sessionFilter);

  useEffect(() => {
    const closeActive = () => {
      const { activeTabId: id, activeSession: session, blocked: stopped } = latest.current;
      if (id && !stopped && !session?.home) void closeSessionSafely(id);
    };
    const forkActive = () => {
      const { activeSession: session, blocked: stopped } = latest.current;
      if (session?.supportsFork && !stopped) forkSession(session.id);
    };
    const openFind = () => {
      if (dialogOpen() || latest.current.showFindInSessions) return;
      if (railModeStore.getSnapshot() === "diff") sendWindowEvent("birdsong:find-diff");
      else if (inFilesMode()) sendWindowEvent("birdsong:find-in-file");
      else setFindOpen(true);
    };
    const openFindSessions = () => {
      if (dialogOpen() || !inSessionsMode()) return;
      setFindOpen(false);
      setFindQuery("");
      setShowFindInSessions(true);
    };

    const commands: KeyCommand[] = [
      { id: "openSettings", run: () => sendWindowEvent("birdsong:open-settings") },
      { id: "openHome", run: () => toggleHome("sessions") },
      { id: "openHomeFiles", run: () => toggleHome("files") },
      { id: "zenMode", run: toggleDetailsVisible },
      {
        // Ctrl+D moves a pinned or snoozed session to Recent. Other text fields keep forward delete.
        id: "unpinEmptySession",
        when: ({ target }) => inSessionsMode() && (inComposer(target) || !isTextEntry(target)) &&
          !latest.current.blocked && !!latest.current.activeTabId,
        run: () => moveSessionToRecent(latest.current),
      },
      { id: "closeSession", when: () => !inFilesMode() && !!latest.current.activeTabId, run: closeActive },
      { id: "forkSession", run: forkActive },
      { id: "renameSession", run: () => sendWindowEvent("birdsong:rename-session") },
      // Not in File Explorer mode, where the editor keeps Cmd/Ctrl+U (undo selection).
      { id: "toggleUnread", when: () => !inFilesMode(), run: () => sendWindowEvent("birdsong:mark-unread") },
      // The rest are Sessions mode commands; File Explorer mode leaves these keys alone.
      { id: "findHistory", when: inSessionsMode, run: openFindSessions },
      {
        id: "find",
        when: () => inSessionsMode() && !latest.current.showFindInSessions,
        run: () => sendWindowEvent("birdsong:find"),
      },
      { id: "newSession", when: inSessionsMode, run: () => setShowNewSession(true) },
    ];
    const onKey = (event: KeyboardEvent) => {
      if (event.defaultPrevented || event.isComposing || dialogOpen()) return;
      runKeyCommand(event, commands);
    };
    const onUsageShortcut = (event: KeyboardEvent) => {
      if (!matchesKeybinding(event, "openUsage")) return;
      if (event.defaultPrevented || event.isComposing || dialogOpen()) return;
      event.preventDefault();
      event.stopPropagation();
      if (!event.repeat) sendWindowEvent("birdsong:open-usage");
    };
    // In Files mode, app commands take precedence over CodeMirror's widget keymaps.
    const beforeEditor = (event: KeyboardEvent) => {
      if (!inFilesMode() || event.defaultPrevented) return;
      onKey(event);
      if (event.defaultPrevented) event.stopPropagation();
    };
    const afterTarget = (event: KeyboardEvent) => {
      if (!inFilesMode()) onKey(event);
    };

    const stops = [
      // Application menu clicks arrive as window events dispatched by preload.
      listenForWindowEvents({
        "birdsong:find": openFind,
        "birdsong:find-sessions": openFindSessions,
        "birdsong:new-session": () => {
          if (inSessionsMode()) setShowNewSession(true);
        },
        "birdsong:fork-session": forkActive,
        "birdsong:close-session": () => {
          if (!inFilesMode()) closeActive();
        },
        "birdsong:open-home": () => toggleHome("sessions"),
        "birdsong:home-files": () => toggleHome("files"),
      }),
      listenForShortcutKey(onUsageShortcut, true),
      listenForShortcutKey(beforeEditor, true),
      listenForShortcutKey(afterTarget),
    ];
    return () => stops.forEach((stop) => stop());
  }, [toggleHome, setFindOpen, setFindQuery, setShowFindInSessions, setShowNewSession]);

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
