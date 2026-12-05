import type { RefObject } from "react";
import type { CursorAskQuestionRequest } from "../../../shared/agentRequests";
import type { Session } from "../../../shared/session";
import type { TranscriptTurn } from "../../../shared/transcript";
import { SessionDiffStats } from "../diff/SessionDiffStats";
import { CopyMarkdownButton } from "../copy/CopyMarkdownButton";
import { AskQuestionBar, type AskQuestionOutcome } from "../permissions/AskQuestionBar";
import { sessionMarkdown } from "../sessions/sessionMarkdown";
import { OpenSubagentIdContext } from "../subagents/OpenSubagentIdContext";
import { VoiceButton } from "../voice/VoiceButton";
import { SessionTranscript } from "./SessionTranscript";
import { ChatComposer } from "./ChatComposer";
import { SessionTitle } from "./SessionTitle";
import "./transcript.css";

interface Props {
  session: Session;
  /** Every session in the rail, offered as `@` mentions. */
  sessions: readonly Session[];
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
  onSend: (text: string) => Promise<void>;
  onRunShell: (command: string) => Promise<void>;
  onInterrupt: () => void;
  askQuestion: CursorAskQuestionRequest | null;
  onAsk: (outcome: AskQuestionOutcome) => void;
}

export function ChatPanel({
  session,
  sessions,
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
  onRunShell,
  onInterrupt,
  askQuestion,
  onAsk,
}: Props) {
  return (
    <section className="panel relative">
      <div className="panel-header">
        <div className="session-header-heading">
          <SessionTitle sessionId={session.id} cwd={session.cwd} title={session.title} />
          <div className="meta">{session.cwd}</div>
        </div>
        <div className="session-header-actions">
          {turns.length ? (
            <CopyMarkdownButton
              text={() => sessionMarkdown(session, turns)}
              label="Copy Session as Markdown"
            />
          ) : null}
          <VoiceButton sessionId={session.id} />
          <SessionDiffStats sessionId={session.id} folders={session.workingFolders} />
        </div>
      </div>

      <OpenSubagentIdContext.Provider value={openSubagentId}>
        <SessionTranscript
          session={session}
          turns={turns}
          focusEventId={focusEventId}
          focusTurnId={focusTurnId}
          focusEventKey={focusEventKey}
          chatRef={chatRef}
          onOpenRightRail={onOpenRightRail}
          onForceOpenRightRail={onForceOpenRightRail}
        />
      </OpenSubagentIdContext.Provider>

      {askQuestion && <AskQuestionBar request={askQuestion} onAnswer={onAsk} />}

      <ChatComposer
        session={session}
        sessions={sessions}
        turns={turns}
        promptFocus={promptFocus}
        onSend={onSend}
        onRunShell={onRunShell}
        onInterrupt={onInterrupt}
      />
    </section>
  );
}
