import { useLayoutEffect, type RefObject } from "react";
import { isSessionSnoozed } from "../../../shared/isSessionSnoozed";
import type { Session } from "../../../shared/session";
import { remoteComputer } from "../computers/remoteComputer";
import "../settings/menus.css";
import "../settings/settingsShortcuts.css";
import { useKeybindingHints } from "../shortcuts/useKeybindingHints";
import { ResumeElsewhereItem } from "./ResumeElsewhereItem";
import { SessionRailMenuItem } from "./SessionRailMenuItem";
import { isSandboxStarting } from "./isSandboxStarting";
import { toggleSessionUnread } from "./toggleSessionUnread";

export function SessionRailMenu({
  menuRef,
  session,
  pinned,
  x,
  y,
  showOpenFolder,
  onRename,
  onTags,
  onRunWorkflow,
  onFork,
  onPin,
  onUnpin,
  onSnooze,
  onStop,
  onClose,
  onDismiss,
}: {
  menuRef: RefObject<HTMLDivElement | null>;
  session: Session;
  pinned: boolean;
  x: number;
  y: number;
  /** Option was held on right-click: add the hidden Open Session Data Folder item. */
  showOpenFolder: boolean;
  onRename: (session: Session) => void;
  onTags: (session: Session) => void;
  onRunWorkflow: (session: Session) => void;
  onFork: (id: string) => void;
  onPin: (id: string) => void;
  onUnpin: (id: string) => void;
  onSnooze: (session: Session) => void;
  onStop: (id: string) => void;
  onClose: (id: string) => void;
  onDismiss: () => void;
}) {
  const hint = useKeybindingHints();
  const snoozed = isSessionSnoozed(session);
  useLayoutEffect(() => {
    const menu = menuRef.current;
    if (!menu) return;
    menu.style.left = `${Math.max(0, Math.min(x, window.innerWidth - menu.offsetWidth))}px`;
    menu.style.top = `${Math.max(0, Math.min(y, window.innerHeight - menu.offsetHeight))}px`;
  }, [menuRef, pinned, session.home, showOpenFolder, x, y]);

  return (
    <div ref={menuRef} className="context-menu" role="menu" style={{ left: x, top: y }}>
      {!session.home && (
        <SessionRailMenuItem
          label={pinned ? "Unpin" : "Pin"}
          {...hint("togglePin")}
          onSelect={() => (pinned ? onUnpin(session.id) : onPin(session.id))}
          onDismiss={onDismiss}
        />
      )}
      <SessionRailMenuItem
        label={snoozed ? "Edit Snooze…" : "Snooze…"}
        {...hint("snoozeSession")}
        onSelect={() => onSnooze(session)}
        onDismiss={onDismiss}
      />
      {session.home && snoozed && (
        // Pinning ends the snooze; Home is already pinned, so this only cancels it.
        <SessionRailMenuItem label="Cancel Snooze"
          onSelect={() => onPin(session.id)} onDismiss={onDismiss} />
      )}
      <SessionRailMenuItem
        label="Rename..."
        {...hint("renameSession")}
        onSelect={() => onRename(session)}
        onDismiss={onDismiss}
      />
      <SessionRailMenuItem
        label={session.unread ? "Mark as Read" : "Mark as Unread"}
        {...hint("toggleUnread")}
        onSelect={() => toggleSessionUnread(session)}
        onDismiss={onDismiss}
      />
      <SessionRailMenuItem
        label="Fork"
        {...hint("forkSession")}
        disabled={!session.supportsFork}
        onSelect={() => onFork(session.id)}
        onDismiss={onDismiss}
      />
      {session.home && (
        <SessionRailMenuItem
          label="Start Fresh"
          onSelect={() => void window.birdsong.startFreshHome()}
          onDismiss={onDismiss}
        />
      )}
      <SessionRailMenuItem label="Tag..." onSelect={() => onTags(session)} onDismiss={onDismiss} />
      <SessionRailMenuItem label="Run Workflow…" disabled={!!session.workflow || !!session.sandbox}
        onSelect={() => onRunWorkflow(session)} onDismiss={onDismiss} />
      {!session.sandbox && <ResumeElsewhereItem session={session} onDismiss={onDismiss} />}
      <div className="context-separator" role="separator" />
      <SessionRailMenuItem
        label="Stop"
        {...hint("stopAgent")}
        disabled={session.status !== "running" && !isSandboxStarting(session)}
        onSelect={() => onStop(session.id)}
        onDismiss={onDismiss}
      />
      {session.home ? null : (
        <SessionRailMenuItem
          label="Close"
          {...hint("closeSession")}
          onSelect={() => onClose(session.id)}
          onDismiss={onDismiss}
        />
      )}
      {showOpenFolder && remoteComputer === null && (
        <>
          <div className="context-separator" role="separator" />
          <SessionRailMenuItem
            label="Open Session Data Folder"
            onSelect={() => void window.birdsong.openSessionFolder(session.id).catch(console.error)}
            onDismiss={onDismiss}
          />
        </>
      )}
    </div>
  );
}
