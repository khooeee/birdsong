import { useEffect, useSyncExternalStore } from "react";
import type { TranscriptTurn } from "../../../shared/transcript";
import { LineIcon } from "../icons/LineIcon";
import { useKeybindingHints } from "../shortcuts/useKeybindingHints";
import { transcriptEndStore } from "./transcriptEndStore";
import { useHasNewMessage } from "./useHasNewMessage";
import "./jumpToBottom.css";

/** Floats over the end of the transcript while the reader is far above it; a dot marks messages that arrived since. */
export function JumpToBottomButton({ sessionId, turns, onJump }: {
  sessionId: string;
  turns: readonly TranscriptTurn[];
  /** Must be stable. */
  onJump: () => void;
}) {
  const end = useSyncExternalStore(transcriptEndStore.subscribe, transcriptEndStore.getSnapshot);
  // Right after a session switch the store still describes the previous transcript.
  const current = end.sessionId === sessionId;
  const hasNew = useHasNewMessage(sessionId, turns, current && end.following);
  const hint = useKeybindingHints()("jumpToBottom", "Jump to Bottom");

  useEffect(() => {
    window.addEventListener("birdsong:jump-to-bottom", onJump);
    return () => window.removeEventListener("birdsong:jump-to-bottom", onJump);
  }, [onJump]);

  if (!current || !end.far) return null;
  return (
    <div className="jump-to-bottom">
      <button
        type="button"
        aria-label={hasNew ? "Jump to Bottom, new messages" : "Jump to Bottom"}
        aria-keyshortcuts={hint.keys}
        data-tooltip={hint.tooltip}
        data-tooltip-align="center"
        // Keep focus in the composer; this button goes away once clicked.
        onMouseDown={(event) => event.preventDefault()}
        onClick={onJump}
      >
        <LineIcon size={16}>
          <path d="M12 5v14M6 13l6 6 6-6" />
        </LineIcon>
        {hasNew && <span className="jump-to-bottom-dot" aria-hidden="true" />}
      </button>
    </div>
  );
}
