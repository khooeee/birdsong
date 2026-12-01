import type { RefObject } from "react";
import type { Session } from "../../../shared/session";
import { SAVE_MARKDOWN_VIEW_LABELS } from "../../../shared/saveMarkdownViewLabels";
import "../settings/menus.css";
import "../settings/settingsShortcuts.css";
import { useKeybindingHints } from "../shortcuts/useKeybindingHints";
import { ResumeElsewhereItem } from "./ResumeElsewhereItem";
import { SessionRailMenuItem } from "./SessionRailMenuItem";
import { saveSessionMarkdown } from "./saveSessionMarkdown";
import { toggleSessionUnread } from "./toggleSessionUnread";

export function SessionRailMenu({
  menuRef,
  session,
  pinned,
  x,
  y,
  onRename,
  onFork,
  onPin,
  onUnpin,
  onStop,
  onClose,
  onDismiss,
}: {
  menuRef: RefObject<HTMLDivElement | null>;
  session: Session;
  pinned: boolean;
  x: number;
  y: number;
  onRename: (session: Session) => void;
  onFork: (id: string) => void;
  onPin: (id: string) => void;
  onUnpin: (id: string) => void;
  onStop: (id: string) => void;
  onClose: (id: string) => void;
  onDismiss: () => void;
}) {
  const hint = useKeybindingHints();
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
      <ResumeElsewhereItem session={session} pinned={pinned} onDismiss={onDismiss} />
      <SessionRailMenuItem
        label={`${SAVE_MARKDOWN_VIEW_LABELS.session}...`}
        onSelect={() => void saveSessionMarkdown(session).catch(console.error)}
        onDismiss={onDismiss}
      />
      <div className="context-separator" role="separator" />
      <SessionRailMenuItem
        label="Stop"
        {...hint("stopAgent")}
        disabled={session.status !== "running"}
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
    </div>
  );
}
