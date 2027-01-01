import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import type { CreateSessionInput } from "../shared/createSessionInput";
import { hasRunningShell } from "../shared/hasRunningShell";
import type { TranscriptTurn } from "../shared/transcript";
import { SessionRail } from "./features/sessions/SessionRail";
import { SessionNotice } from "./features/sessions/SessionNotice";
import { useAppSessionState } from "./features/sessions/useAppSessionState";
import { ChatPanel } from "./features/chat/ChatPanel";
import { RightRail } from "./features/chat/RightRail";
import { useRightRail } from "./features/chat/useRightRail";
import { useTurnDetailsEvent } from "./features/chat/useTurnDetailsEvent";
import { transcriptEndStore } from "./features/chat/transcriptEndStore";
import { useChatActions } from "./features/chat/useChatActions";
import { useSessionScrollPosition } from "./features/sessions/useSessionScrollPosition";
import { useAppShortcuts } from "./features/shortcuts/useAppShortcuts";
import { useMenuCommands } from "./features/shortcuts/useMenuCommands";
import { requestPromptFocus } from "./features/shortcuts/paneFocus";
import { FindBar } from "./features/find/FindBar";
import { FindInHistoryModal } from "./features/find/FindInHistoryModal";
import { useFindUiState } from "./features/find/useFindUiState";
import { NewSessionModal } from "./features/sessions/NewSessionModal";
import { useSessionFilter } from "./features/sessions/useSessionFilter";
import { useSessionRailActions } from "./features/sessions/useSessionRailActions";
import { useCores3Bluetooth } from "./features/cores3/useCores3Bluetooth";
import { useCompletionSound } from "./features/sound/useCompletionSound";
import { useVoiceConnection } from "./features/voice/useVoiceConnection";
import { useVoiceOnChime } from "./features/voice/useVoiceOnChime";
import { SubagentOpenContext } from "./features/subagents/SubagentOpenContext";
import { useSubagentTranscripts } from "./features/subagents/useSubagentTranscripts";
import { LazyFilesView } from "./features/explorer/LazyFilesView";
import { useRailMode } from "./features/explorer/useRailMode";
import { railModeStore } from "./features/explorer/railModeStore";
import { useFileShortcuts } from "./features/explorer/useFileShortcuts";
import { useSessionFiles } from "./features/explorer/useSessionFiles";
import { useRailModeShortcuts } from "./features/explorer/useRailModeShortcuts";
import { useQuitGuard } from "./features/editor/useQuitGuard";
import { LazyDiffView } from "./features/diff/LazyDiffView";
import { ImageViewer } from "./features/images/ImageViewer";
import { imageViewer } from "./features/images/imageViewerStore";

/** Stable fallback so memoized SessionTranscript does not re-render on a new `[]`. */
const NO_TURNS: TranscriptTurn[] = [];

export function App() {
  useCompletionSound();
  useVoiceConnection();
  useCores3Bluetooth();
  useVoiceOnChime();
  useFileShortcuts();
  useSessionFiles();
  useRailModeShortcuts();
  useMenuCommands();
  useQuitGuard();
  const {
    pinnedSessions,
    unpinnedSessions,
    activeTabId,
    activeSession,
    selectSession,
    transcripts,
    loadError,
    focusEvent,
    setFocusEvent,
    sessionNotice,
    setSessionNotice,
  } = useAppSessionState();
  const railActions = useSessionRailActions();
  const { subagentTranscripts, loadingSubagents, loadSubagentTranscript } = useSubagentTranscripts();
  const mode = useRailMode();
  const filesMode = mode === "files";
  const sessionsMode = mode === "sessions";

  const viewedImage = useSyncExternalStore(imageViewer.subscribe, imageViewer.getSnapshot);
  useEffect(() => { imageViewer.close(); }, [activeTabId, mode]);

  const [showNewSession, setShowNewSession] = useState(false);
  const [sessionFilter, setSessionFilter] = useSessionFilter(pinnedSessions, unpinnedSessions);
  const [promptFocusSessionId, setPromptFocusSessionId] = useState<string | null>(null);
  const {
    showFindInSessions,
    setShowFindInSessions,
    findOpen,
    findQuery,
    setFindQuery,
    findFocusKey,
    findFromTabSwitch,
    findScope,
    findScopeRef,
    closeFind,
    setFindVisible,
  } = useFindUiState(activeTabId);
  const chatRef = useRef<HTMLDivElement>(null);
  const rightRailScrollRef = useRef<HTMLDivElement>(null);
  const { jumpToEnd: pinTranscriptToBottom, heldMessageId } = useSessionScrollPosition(activeTabId, chatRef, transcriptEndStore.set);

  const {
    rightRailView,
    closeRightRail,
    toggleRightRail,
    forceRightRail,
    toggleSubagentRightRail,
    toggleBackgroundTaskRightRail,
  } = useRightRail({
    activeSession,
    transcripts,
    subagentTranscripts,
    loadingSubagents,
  });

  const openSubagent = useCallback((sessionId: string, subagentId: string) => {
    loadSubagentTranscript(sessionId, subagentId);
    toggleSubagentRightRail(subagentId);
  }, [loadSubagentTranscript, toggleSubagentRightRail]);

  const findRootRefs = useMemo(() => {
    if (findScope) return [findScopeRef];
    if (rightRailView) return [rightRailScrollRef];
    return [chatRef];
  }, [findScope, rightRailView]);
  const railOpen = !!rightRailView;
  const findScopeName = findScope ? "message" : railOpen ? "turn-details" : "session";

  useTurnDetailsEvent(toggleRightRail);

  // Each tab keeps its right rail open (or closed) across tab switches.
  const selectTab = useCallback((id: string, focus?: "prompt") => {
    setPromptFocusSessionId(focus === "prompt" ? id : null);
    if (focus === "prompt") railModeStore.set("sessions");
    selectSession(id);
    setFocusEvent(null);
  }, [selectSession, setFocusEvent]);

  const promptFocus = useAppShortcuts({
    pinned: pinnedSessions,
    unpinned: unpinnedSessions,
    activeTabId,
    activeSession,
    selectTab,
    showNewSession,
    showFindInSessions,
    findOpen,
    rightRailOpen: !!rightRailView && sessionsMode,
    shellRunning: !!activeSession && hasRunningShell(transcripts[activeSession.id] ?? NO_TURNS),
    sessionFilter,
    setFindOpen: setFindVisible,
    setFindQuery,
    setShowNewSession,
    setShowFindInSessions,
    onCloseRightRail: closeRightRail,
  });

  const activeSessionId = activeSession?.id;
  useEffect(() => {
    if (!sessionsMode || !promptFocusSessionId || activeSessionId !== promptFocusSessionId) return;
    setPromptFocusSessionId(null);
    requestPromptFocus();
  }, [activeSessionId, promptFocusSessionId, sessionsMode]);

  const createSession = useCallback(async (input: CreateSessionInput) => {
    await window.birdsong.createSession(input);
    railModeStore.set("sessions");
    setShowNewSession(false);
  }, []);

  const chat = useChatActions(activeTabId, pinTranscriptToBottom);

  return (
    <SubagentOpenContext.Provider value={openSubagent}>
      <div className="app">
        <SessionRail
          pinned={pinnedSessions}
          unpinned={unpinnedSessions}
          activeTabId={activeTabId}
          historyFocusKey={focusEvent?.sessionId === activeTabId ? focusEvent.key : undefined}
          filter={sessionFilter}
          onFilter={setSessionFilter}
          onSelect={selectTab}
          onAdd={() => setShowNewSession(true)}
          {...railActions}
        />

        <div className="main relative">
          {sessionNotice && (
            <SessionNotice message={sessionNotice} onDismiss={() => setSessionNotice(null)} />
          )}

          {findOpen && activeSession && sessionsMode && (
            <FindBar
              key={`${activeTabId}:${findScope?.getAttribute("data-event-id") ?? findScopeName}`}
              query={findQuery}
              onQuery={setFindQuery}
              rootRefs={findRootRefs}
              rootsKey={`${railOpen ? 1 : 0}:${findScope?.getAttribute("data-event-id") ?? ""}`}
              scope={findScopeName}
              focusKey={findFocusKey}
              fromTabSwitch={findFromTabSwitch}
              onClose={closeFind}
            />
          )}

          {/* Stays mounted under File Explorer mode so the transcript keeps its scroll position. */}
          <div className="main-view" hidden={!sessionsMode}>
            {activeSession ? (
              <ChatPanel
                session={activeSession}
                turns={transcripts[activeSession.id] ?? NO_TURNS}
                loading={!transcripts[activeSession.id]}
                loadError={loadError}
                heldMessageId={heldMessageId}
                focusEventId={focusEvent?.id ?? null}
                focusTurnId={focusEvent?.turnId ?? null}
                focusEventKey={focusEvent?.key ?? 0}
                promptFocus={promptFocus}
                chatRef={chatRef}
                onJumpToBottom={pinTranscriptToBottom}
                onOpenRightRail={toggleRightRail}
                onForceOpenRightRail={forceRightRail}
                openSubagentId={rightRailView?.subagent?.id ?? null}
                openBackgroundTaskId={rightRailView?.backgroundTask?.id ?? null}
                onOpenBackgroundTask={toggleBackgroundTaskRightRail}
                onSend={chat.send}
                onRunShell={chat.runShell}
                onInterrupt={chat.interrupt}
              />
            ) : (
              <section className="panel">
                <div className="empty">Select or create a session to begin.</div>
              </section>
            )}
          </div>
          {filesMode ? <LazyFilesView session={activeSession} /> : null}
          {mode === "diff" ? <LazyDiffView session={activeSession} /> : null}
          {viewedImage && sessionsMode ? (
            <ImageViewer key={viewedImage} name={viewedImage} />
          ) : null}
        </div>

        {rightRailView && sessionsMode ? (
          <RightRail
            session={rightRailView.session}
            turn={rightRailView.turn}
            subagent={rightRailView.subagent}
            backgroundTask={rightRailView.backgroundTask}
            forkable={rightRailView.forkable}
            scrollRef={rightRailScrollRef}
            focusEventId={rightRailView.focusEventId}
            focusKey={rightRailView.focusKey}
            onClose={closeRightRail}
          />
        ) : null}

        {showNewSession && (
          <NewSessionModal
            onCancel={() => setShowNewSession(false)}
            onCreate={createSession}
          />
        )}

        <FindInHistoryModal
          open={showFindInSessions}
          onCancel={() => setShowFindInSessions(false)}
          onSelect={(hit) => {
            setShowFindInSessions(false);
            setSessionFilter((filter) => ({ ...filter, query: "" }));
            railModeStore.set("sessions");
            void window.birdsong.navigateToEvent(hit.sessionId, hit.turnId, hit.eventId);
          }}
        />
      </div>
    </SubagentOpenContext.Provider>
  );
}
