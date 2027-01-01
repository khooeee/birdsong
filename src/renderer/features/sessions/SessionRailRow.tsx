import { memo, type MouseEvent as ReactMouseEvent } from "react";
import { sandboxProviderLabel } from "../../../shared/sandboxProvider";
import type { Session } from "../../../shared/session";
import { BackgroundTaskIndicator } from "../backgroundTasks/BackgroundTaskIndicator";
import { projectFolderName } from "../explorer/projectFolderName";
import { HouseIcon } from "../icons/HouseIcon";
import { SessionRailLabel } from "./SessionRailLabel";
import { SessionRailPinButton } from "./SessionRailPinButton";
import { SessionRailRename } from "./SessionRailRename";
import { SessionResumeIndicator } from "./SessionResumeIndicator";
import { snoozeLabel } from "./snoozeLabel";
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
  const folderAndAgent = session.sandbox
    ? `${sandboxProviderLabel(session.sandbox.provider)} · ${session.sandbox.repo}`
    : folder ? `${folder} (${session.agent})` : session.agent;
  // A div, not a <button>: the row contains the pin button, and buttons cannot nest.
  return (
    <div
      role="button"
      tabIndex={0}
      className={`rail-session ${active ? "active" : ""} ${session.status === "connecting" ? "creating" : ""}`}
      data-rail-session-id={session.id}
      data-tooltip={`${session.title}\n${session.cwd}`}
      data-tooltip-side="right"
      onClick={() => onSelect(session.id)}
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
        snooze={session.snooze && snoozeLabel(session.snooze)}
      />
      {session.resumeAt !== undefined && <SessionResumeIndicator resumeAt={session.resumeAt} />}
      <SessionVoiceIndicator sessionId={session.id} />
      <BackgroundTaskIndicator session={session} />
      <span className="rail-session-end">
        {session.permissionRequest ? (
          <span className="rail-approval" role="status" aria-label="Needs approval" data-tooltip="Needs approval" data-tooltip-side="right">
            !
          </span>
        ) : session.question ? (
          <span className="rail-approval" role="status" aria-label="Asks a question" data-tooltip="Asks a question" data-tooltip-side="right">
            ?
          </span>
        ) : session.status === "running" ? (
          <span className="rail-spinner" role="status" aria-label="Agent thinking" />
        ) : session.interrupted ? (
          <span className="rail-interrupted" role="status" aria-label="Interrupted" data-tooltip="Interrupted" data-tooltip-side="right" />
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
