import { memo, useContext, type ReactNode } from "react";
import type { FileChange } from "../../../shared/fileChange";
import type { TranscriptItem } from "../../../shared/transcript";
import { stripCursorStreamNoise } from "../../../shared/cursorStreamNoise";
import { MessageBookmarkButton } from "../bookmarks/MessageBookmarkButton";
import { SessionBookmarksContext } from "../bookmarks/SessionBookmarksContext";
import { MarkdownBody } from "../markdown/MarkdownBody";
import { FileChanges } from "../files/FileChanges";
import { TranscriptImages } from "../images/TranscriptImages";
import { formatDetailTimestamp } from "../settings/formatDetailTimestamp";
import { CopyMarkdownButton } from "../copy/CopyMarkdownButton";
import { ForkEventButton } from "../copy/ForkEventButton";
import { TurnDetailsButton } from "../copy/TurnDetailsButton";
import { OpenSubagentButton } from "../subagents/OpenSubagentButton";
import { QueuedStatus } from "./QueuedStatus";
import type { MessageSession } from "./useMessageSession";

/** Renders one transcript leaf (user / assistant / thought / tool / …). */
export const TranscriptMessage = memo(function TranscriptMessage({
  session,
  item,
  bookmarkTurnId,
  onToggleDetails,
  extraFileChanges,
  extraImages,
  planAction,
  forkable,
  label,
}: {
  session: MessageSession;
  item: TranscriptItem;
  bookmarkTurnId?: string;
  /** Arrow control to the right of copy — toggles the turn-details rail. */
  onToggleDetails?: () => void;
  /** The turn boundary can be forked by the agent that handled it. */
  forkable?: boolean;
  /** Extra file changes shown under this message (aggregated turn files). */
  extraFileChanges?: FileChange[];
  /** Extra images shown under this message (aggregated turn tool images). */
  extraImages?: string[];
  planAction?: ReactNode;
  /** Pill text; defaults to the role. */
  label?: string;
}) {
  const bookmarks = useContext(SessionBookmarksContext);
  const isPlan = !!item.planAgentSessionId;
  const text = stripCursorStreamNoise(session.agent, item.text);
  const changes = extraFileChanges?.length ? extraFileChanges : item.fileChanges;
  const markdown =
    item.role === "assistant" || item.role === "user" || item.role === "thought" || item.role === "voice";
  const copyMarkdown = markdown && text ? text : undefined;
  const canBookmark = bookmarks && bookmarkTurnId && !item.queued;
  const showActions = forkable || !!text || !!onToggleDetails || !!item.subagentId || canBookmark;

  return (
    <div
      className={`message ${item.role}${isPlan ? " plan-reply" : ""}${changes?.length ? " has-file-changes" : ""}${item.queued ? " queued" : ""}`}
      data-event-id={item.id}
      data-find-text={text}
      data-copy-markdown={copyMarkdown}
      data-turn-details={onToggleDetails ? "" : undefined}
    >
      {item.role !== "stopped" && (
        <div className="row">
          <span className="kind-pill">{isPlan ? "Plan" : label ?? item.role}</span>
          {item.queued ? <QueuedStatus /> : null}
          {item.toolStatus && <span className="tool-status">{item.toolStatus}</span>}
          <span className="event-timestamp">
            {formatDetailTimestamp(item.at)}
          </span>
        </div>
      )}
      {changes?.length ? (
        <>
          {markdown && text ? <MarkdownBody text={text} /> : null}
          {/* Edit tools' text is the file labels below; a shell command's text is the command. */}
          {!markdown && text && (!item.fileChanges?.length || text === item.toolTitle) ? (
            <div className="body">{text}</div>
          ) : null}
          <FileChanges
            changes={changes}
            cwd={session.cwd}
            sessionId={session.id}
            status={item.toolStatus}
            compact={!!extraFileChanges?.length}
          />
        </>
      ) : markdown ? (
        <MarkdownBody text={text} />
      ) : (
        <div className="body">{text}</div>
      )}
      <TranscriptImages names={extraImages?.length ? extraImages : item.images} />
      {item.subagentId && item.toolTitle ? <div className="subagent-row-task">{item.toolTitle}</div> : null}
      {planAction}
      {showActions ? (
        <div className="event-actions">
          {forkable ? (
            <ForkEventButton sessionId={session.id} eventId={item.id} />
          ) : null}
          {text ? <CopyMarkdownButton text={text} label="Copy Message" /> : null}
          {canBookmark ? <MessageBookmarkButton store={bookmarks} turnId={bookmarkTurnId} eventId={item.id} /> : null}
          {item.subagentId ? (
            <OpenSubagentButton sessionId={session.id} subagentId={item.subagentId} />
          ) : null}
          {onToggleDetails ? <TurnDetailsButton onToggle={onToggleDetails} /> : null}
        </div>
      ) : null}
    </div>
  );
});
