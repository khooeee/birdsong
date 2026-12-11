import { useEffect, useMemo, type RefObject } from "react";
import type { CursorAskQuestionRequest } from "../../../shared/agentRequests";
import type { Session } from "../../../shared/session";
import type { TranscriptTurn } from "../../../shared/transcript";
import { SessionBookmarksButton } from "../bookmarks/SessionBookmarksButton";
import { SessionBookmarksContext } from "../bookmarks/SessionBookmarksContext";
import { SessionBookmarksStore } from "../bookmarks/SessionBookmarksStore";
import { SessionDiffStats } from "../diff/SessionDiffStats";
import { CopyMarkdownButton } from "../copy/CopyMarkdownButton";
import { AskQuestionBar, type AskQuestionOutcome } from "../permissions/AskQuestionBar";
import { PermissionBar } from "../permissions/PermissionBar";
import { sessionMarkdown } from "../sessions/sessionMarkdown";
import { OpenSubagentIdContext } from "../subagents/OpenSubagentIdContext";
import { VoiceButton } from "../voice/VoiceButton";
import { WorkflowBar } from "../workflows/WorkflowBar";
import { SessionTranscript } from "./SessionTranscript";
import { ChatComposer } from "./ChatComposer";
import { SessionPullRequestLinks } from "./SessionPullRequestLinks";
import { SessionTitle } from "./SessionTitle";
import "./transcript.css";

interface Props {
  session: Session;
  turns: TranscriptTurn[];
  focusEventId: string | null;
  focusTurnId: string | null;
  focusEventKey: number;
  promptFocus: number;
  chatRef: RefObject<HTMLDivElement | null>;
  onOpenRightRail: (turnId: string, focusEventId?: string) => void;
  onForceOpenRightRail: (turnId: string, focusEventId?: string) => void;
  /** Subagent shown in the right rail; its chip in the transcript looks pressed. */
  openSubagentId: string | null;
  onSend: (text: string, revision?: number) => Promise<void>;
  onBuild: (eventId: string) => Promise<void>;
  onRunShell: (command: string, revision?: number) => Promise<void>;
  onInterrupt: () => void;
  askQuestion: CursorAskQuestionRequest | null;
  onAsk: (outcome: AskQuestionOutcome) => void;
}

export function ChatPanel({
  session,
  turns,
  focusEventId,
  focusTurnId,
  focusEventKey,
  promptFocus,
  chatRef,
  onOpenRightRail,
  onForceOpenRightRail,
  openSubagentId,
  onSend,
  onBuild,
  onRunShell,
  onInterrupt,
  askQuestion,
  onAsk,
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
          <div className="meta">{session.cwd}</div>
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
          <SessionDiffStats sessionId={session.id} folders={session.workingFolders} />
        </div>
      </div>

      <OpenSubagentIdContext.Provider value={openSubagentId}>
        <SessionBookmarksContext.Provider value={bookmarks}>
          <SessionTranscript
            session={session}
            turns={turns}
            focusEventId={focusEventId}
            focusTurnId={focusTurnId}
            focusEventKey={focusEventKey}
            chatRef={chatRef}
            onBuild={onBuild}
            onOpenRightRail={onOpenRightRail}
            onForceOpenRightRail={onForceOpenRightRail}
          />
        </SessionBookmarksContext.Provider>
      </OpenSubagentIdContext.Provider>

      {askQuestion && <AskQuestionBar request={askQuestion} onAnswer={onAsk} />}
      {session.workflow && <WorkflowBar key={session.id} sessionId={session.id} workflow={session.workflow} />}
      {session.permissionRequest && <PermissionBar sessionId={session.id} request={session.permissionRequest} />}

      <ChatComposer
        session={session}
        turns={turns}
        promptFocus={promptFocus}
        onSend={onSend}
        onRunShell={onRunShell}
        onInterrupt={onInterrupt}
      />
    </section>
  );
}
