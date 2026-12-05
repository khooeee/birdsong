import { useState, type ClipboardEvent, type KeyboardEvent, type RefObject } from "react";
import type { SlashCommand } from "../../../shared/session";
import { MentionMenu } from "../mentions/MentionMenu";
import type { MentionSource } from "../mentions/MentionSource";
import { useMentionMenu } from "../mentions/useMentionMenu";
import { composerMenuKey } from "./composerMenuKey";
import { onComposerContextMenu } from "./onComposerContextMenu";
import { SlashCommandMenu } from "./SlashCommandMenu";
import { useSlashMenu } from "./useSlashMenu";

export function ComposerPrompt({
  draft,
  placeholder,
  promptRef,
  commands,
  mentions,
  className,
  disabled,
  onDraftChange,
  onKeyDown,
  onPaste,
}: {
  draft: string;
  placeholder: string;
  promptRef: RefObject<HTMLTextAreaElement | null>;
  commands: SlashCommand[];
  /** Offer `@` mentions of these files, folders and sessions; none without it. */
  mentions?: MentionSource;
  className?: string;
  disabled?: boolean;
  onDraftChange: (text: string) => void;
  onKeyDown: (event: KeyboardEvent<HTMLTextAreaElement>) => boolean;
  onPaste: (event: ClipboardEvent<HTMLTextAreaElement>) => void;
}) {
  const [caret, setCaret] = useState(draft.length);
  const slash = useSlashMenu(draft, commands, onDraftChange, promptRef);
  const mention = useMentionMenu({ draft, caret, source: mentions, onDraftChange, promptRef });
  const menu = slash.open ? slash : mention.open ? mention : null;

  return (
    <div className="composer-prompt">
      {slash.open ? (
        <SlashCommandMenu commands={slash.matches} activeIndex={slash.activeIndex} onPick={slash.pickCommand} />
      ) : mention.open ? (
        <MentionMenu options={mention.options} activeIndex={mention.activeIndex} onPick={mention.pickAt} />
      ) : null}
      <textarea
        ref={promptRef}
        className={className}
        data-history-when-empty="true"
        value={draft}
        placeholder={placeholder}
        spellCheck={false}
        disabled={disabled}
        onChange={(e) => {
          setCaret(e.target.selectionStart);
          onDraftChange(e.target.value);
        }}
        onSelect={(e) => setCaret(e.currentTarget.selectionStart)}
        onPaste={onPaste}
        onContextMenu={onComposerContextMenu}
        onKeyDown={(e) => {
          const action = menu ? composerMenuKey(e) : null;
          if (menu && action) {
            e.preventDefault();
            // Escape closes the menu, not the view around the composer.
            if (action === "dismiss") e.stopPropagation();
            menu[action]();
            return;
          }
          if (onKeyDown(e)) e.preventDefault();
        }}
      />
    </div>
  );
}
