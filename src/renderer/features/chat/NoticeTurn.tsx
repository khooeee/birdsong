import { memo } from "react";
import { splitAtLink } from "../../../shared/splitAtLink";
import type { TranscriptTurn } from "../../../shared/transcript";
import { MarkdownLink } from "../markdown/MarkdownLink";

/** A note Birdsong added to the session itself, such as a snooze ending, as a quiet line between turns. */
export const NoticeTurn = memo(function NoticeTurn({ turn }: { turn: TranscriptTurn }) {
  const notice = turn.assistant;
  const parts = notice && splitAtLink(notice);
  return (
    <div className="session-turn notice-turn" data-turn-id={turn.id}>
      <div className="message notice" data-event-id={notice?.id}>
        <div className="body">
          {parts
            ? <>{parts.before}<MarkdownLink href={parts.link.url}>{parts.link.label}</MarkdownLink>{parts.after}</>
            : notice?.text}
        </div>
      </div>
    </div>
  );
});
