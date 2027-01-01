import { useEffect, useMemo, type RefObject } from "react";
import { sandboxProviderLabel } from "../../../shared/sandboxProvider";
import type { Session } from "../../../shared/session";
import type { TranscriptTurn } from "../../../shared/transcript";
import { BackgroundTaskBar } from "../backgroundTasks/BackgroundTaskBar";
import { SessionBookmarksButton } from "../bookmarks/SessionBookmarksButton";
import { SessionBookmarksContext } from "../bookmarks/SessionBookmarksContext";
import { SessionBookmarksStore } from "../bookmarks/SessionBookmarksStore";
import { SessionDiffStats } from "../diff/SessionDiffStats";
import { CopyMarkdownButton } from "../copy/CopyMarkdownButton";
import { PermissionBar } from "../permissions/PermissionBar";
import { QuestionCard } from "../questions/QuestionCard";
import { sessionMarkdown } from "../sessions/sessionMarkdown";
import { OpenSubagentIdContext } from "../subagents/OpenSubagentIdContext";
import { VoiceButton } from "../voice/VoiceButton";
import { WorkflowBar } from "../workflows/WorkflowBar";
import { SessionTranscript } from "./SessionTranscript";
import { ChatComposer } from "./ChatComposer";
import { JumpToBottomButton } from "./JumpToBottomButton";
import { SessionPullRequestLinks } from "./SessionPullRequestLinks";
import { SessionTitle } from "./SessionTitle";
import "./transcript.css";

interface Props {
  session: Session;
  turns: TranscriptTurn[];
  /** The transcript has not arrived yet. */
  loading: boolean;
  /** Why it could not be loaded. */
  loadError: string | null;
  /** The message to keep in place in a session that was left scrolled up. Must be stable. */
  heldMessageId: (sessionId: string) => string | undefined;
  focusEventId: string | null;
  focusTurnId: string | null;
  focusEventKey: number;
  promptFocus: number;
  chatRef: RefObject<HTMLDivElement | null>;
  onJumpToBottom: () => void;
  onOpenRightRail: (turnId: string, focusEventId?: string) => void;
  onForceOpenRightRail: (turnId: string, focusEventId?: string) => void;
  /** Subagent shown in the right rail; its chip in the transcript looks pressed. */
  openSubagentId: string | null;
  /** Background task whose output the right rail shows. */
  openBackgroundTaskId: string | null;
  onOpenBackgroundTask: (taskId: string) => void;
  onSend: (text: string, revision?: number, messageId?: string) => Promise<void>;
  onRunShell: (command: string, revision?: number) => Promise<void>;
  onInterrupt: () => void;
}

export function ChatPanel({
  session,
  turns,
  loading,
  loadError,
  heldMessageId,
  focusEventId,
  focusTurnId,
  focusEventKey,
  promptFocus,
  chatRef,
  onJumpToBottom,
  onOpenRightRail,
  onForceOpenRightRail,
  openSubagentId,
  openBackgroundTaskId,
  onOpenBackgroundTask,
  onSend,
  onRunShell,
  onInterrupt,
}: Props) {
  const bookmarks = useMemo(() => new SessionBookmarksStore(session.id), [session.id]);
  useEffect(() => {
    const unsubscribe = window.birdsong.onSessionBookmarks(({ sessionId, snapshot }) => {
      if (sessionId === bookmarks.sessionId) bookmarks.receive(snapshot);
    });
    void bookmarks.load();
    return unsubscribe;
  }, [bookmarks]);

  return (
    <section className="panel relative">
      <div className="panel-header">
        <div className="session-header-heading">
          <SessionTitle sessionId={session.id} cwd={session.cwd} title={session.title} />
          <div className="meta">{session.sandbox ? `${sandboxProviderLabel(session.sandbox.provider)} · ${session.sandbox.repo}` : session.cwd}</div>
          <SessionPullRequestLinks key={session.id} sessionId={session.id} urls={session.pullRequestUrls} />
        </div>
        <div className="session-header-actions">
          {turns.length ? (
            <CopyMarkdownButton
              text={() => sessionMarkdown(session, turns)}
              label="Copy Session as Markdown"
            />
          ) : null}
          <SessionBookmarksButton key={session.id} store={bookmarks} turns={turns} />
          <VoiceButton sessionId={session.id} />
          {!session.sandbox && <SessionDiffStats sessionId={session.id} folders={session.workingFolders} />}
        </div>
      </div>

      <OpenSubagentIdContext.Provider value={openSubagentId}>
        <SessionBookmarksContext.Provider value={bookmarks}>
          <SessionTranscript
            session={session}
            turns={turns}
            loading={loading}
            loadError={loadError}
            heldMessageId={heldMessageId}
            focusEventId={focusEventId}
            focusTurnId={focusTurnId}
            focusEventKey={focusEventKey}
            chatRef={chatRef}
            onOpenRightRail={onOpenRightRail}
            onForceOpenRightRail={onForceOpenRightRail}
          />
        </SessionBookmarksContext.Provider>
      </OpenSubagentIdContext.Provider>
      <JumpToBottomButton sessionId={session.id} turns={turns} onJump={onJumpToBottom} />

      {session.workflow && <WorkflowBar key={session.id} sessionId={session.id} workflow={session.workflow} />}
      {session.backgroundTasks?.length ? (
        <BackgroundTaskBar key={`tasks:${session.id}`} sessionId={session.id} tasks={session.backgroundTasks}
          openTaskId={openBackgroundTaskId} onOpenTask={onOpenBackgroundTask} />
      ) : null}
      {session.question && (
        <QuestionCard key={session.question.requestId} sessionId={session.id} question={session.question} />
      )}
      {session.permissionRequest && (
        <PermissionBar key={session.permissionRequest.requestId} sessionId={session.id} request={session.permissionRequest} />
      )}

      {session.sandbox?.deleted ? (
        <div className="meta">This sandbox was deleted. The transcript is read-only.</div>
      ) : <ChatComposer
        session={session}
        turns={turns}
        promptFocus={promptFocus}
        onSend={onSend}
        onRunShell={onRunShell}
        onInterrupt={onInterrupt}
      />}
    </section>
  );
}
