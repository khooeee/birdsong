import { memo, type MouseEvent as ReactMouseEvent } from "react";
import type { Session } from "../../../shared/session";
import { projectFolderName } from "../explorer/projectFolderName";
import { HouseIcon } from "../icons/HouseIcon";
import { SessionRailLabel } from "./SessionRailLabel";
import { SessionRailPinButton } from "./SessionRailPinButton";
import { SessionRailRename } from "./SessionRailRename";
import { SessionResumeIndicator } from "./SessionResumeIndicator";
import { SessionSnoozeIndicator } from "./SessionSnoozeIndicator";
import { requestPromptFocus } from "../shortcuts/paneFocus";
import { SessionVoiceIndicator } from "../voice/SessionVoiceIndicator";

type Props = {
  session: Session;
  isPinned: boolean;
  active: boolean;
  renaming: boolean;
  setRename: (session: Session | null) => void;
  onSelect: (id: string) => void;
  onRenameSession: (id: string, title: string) => void;
  onPin: (id: string) => void;
  onUnpin: (id: string) => void;
  onOpenSessionMenu: (event: ReactMouseEvent, session: Session) => void;
};

/** Chat row in the session rail (or its inline rename field). */
export const SessionRailRow = memo(function SessionRailRow({
  session,
  isPinned,
  active,
  renaming,
  setRename,
  onSelect,
  onRenameSession,
  onPin,
  onUnpin,
  onOpenSessionMenu,
}: Props) {
  if (renaming) {
    return (
      <SessionRailRename
        title={session.title}
        onSave={(title) => {
          onRenameSession(session.id, title);
          setRename(null);
          requestPromptFocus();
        }}
        onCancel={() => setRename(null)}
      />
    );
  }

  const folder = projectFolderName(session.cwd);
  const folderAndAgent = folder ? `${folder} (${session.agent})` : session.agent;
  // A div, not a <button>: the row contains the pin button, and buttons cannot nest.
  return (
    <div
      role="button"
      tabIndex={0}
      className={`rail-session ${active ? "active" : ""} ${session.status === "connecting" ? "creating" : ""}`}
      data-tooltip={`${session.title}\n${session.cwd}`}
      data-tooltip-side="right"
      onClick={() => onSelect(session.id)}
      onKeyDown={(event) => {
        if (event.target !== event.currentTarget) return;
        if (event.key !== "Enter" && event.key !== " ") return;
        event.preventDefault();
        onSelect(session.id);
      }}
      onDoubleClick={(event) => {
        if ((event.target as HTMLElement).closest(".rail-pin-btn")) return;
        event.preventDefault();
        setRename(session);
      }}
      onContextMenu={(e) => onOpenSessionMenu(e, session)}
    >
      {session.home ? <HouseIcon className="rail-home-icon" /> : null}
      <SessionRailLabel
        title={session.title}
        folderAndAgent={folderAndAgent}
        detail={session.home ? session.error ?? undefined : undefined}
      />
      {session.resumeAt !== undefined && <SessionResumeIndicator resumeAt={session.resumeAt} />}
      {(session.snoozedUntil !== undefined || session.snoozedPullRequest) && (
        <SessionSnoozeIndicator until={session.snoozedUntil} pullRequestUrl={session.snoozedPullRequest?.url} />
      )}
      <SessionVoiceIndicator sessionId={session.id} />
      <span className="rail-session-end">
        {session.status === "running" ? (
          <span className="rail-spinner" role="status" aria-label="Agent thinking" />
        ) : session.paused ? (
          <span className="rail-paused" role="status" aria-label="Stopped" data-tooltip="Stopped" data-tooltip-side="right" />
        ) : session.unread ? (
          <span className="rail-unread" role="status" aria-label="Unread" />
        ) : null}
        {session.home ? null : (
          <SessionRailPinButton
            pinned={isPinned}
            onToggle={() => (isPinned ? onUnpin(session.id) : onPin(session.id))}
          />
        )}
      </span>
    </div>
  );
});
