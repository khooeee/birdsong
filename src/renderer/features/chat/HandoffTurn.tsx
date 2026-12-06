import { memo, useState } from "react";
import type { TranscriptTurn } from "../../../shared/transcript";
import { MarkdownBody } from "../markdown/MarkdownBody";

/** "Continued with …": where Continue with moved the session to another agent, and the brief that agent got. */
export const HandoffTurn = memo(function HandoffTurn({ turn }: { turn: TranscriptTurn }) {
  const [open, setOpen] = useState(false);
  const brief = turn.assistant?.text;
  return (
    <div className="session-turn handoff-turn" data-turn-id={turn.id}>
      <div className="handoff-divider">
        <span>{turn.user?.text}</span>
        {brief ? (
          <button type="button" className="handoff-toggle" aria-expanded={open} onClick={() => setOpen(!open)}>
            {open ? "Hide brief" : "Brief"}
          </button>
        ) : null}
      </div>
      {open && brief ? <div className="handoff-brief"><MarkdownBody text={brief} /></div> : null}
    </div>
  );
});
