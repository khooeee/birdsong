import { memo, useEffect, useRef } from "react";
import { AGENT_LABELS } from "../../../shared/agentLabels";
import { highlightMatches } from "../goToFile/highlightMatches";
import type { MentionOption } from "./MentionOption";

interface Props {
  index: number;
  option: MentionOption;
  active: boolean;
  onPick: (index: number) => void;
}

/** A file or folder (name, then the folder holding it), or a session (title, then its agent). */
export const MentionMenuRow = memo(function MentionMenuRow({ index, option, active, onPick }: Props) {
  const ref = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (active) ref.current?.scrollIntoView({ block: "nearest" });
  }, [active]);
  let name;
  let detail;
  if (option.kind === "session") {
    name = highlightMatches(option.session.title, 0, option.positions);
    detail = `Session · ${AGENT_LABELS[option.session.agent]}`;
  } else {
    const { label, nameStart, kind } = option.entry;
    name = <>{highlightMatches(label.slice(nameStart), nameStart, option.positions)}{kind === "dir" ? "/" : null}</>;
    detail = nameStart === 0 ? null : highlightMatches(label.slice(0, nameStart - 1), 0, option.positions);
  }
  return (
    <li>
      <button
        ref={ref}
        type="button"
        role="option"
        aria-selected={active}
        className={`slash-command-item mention-item${active ? " active" : ""}`}
        // Keep focus in the prompt.
        onMouseDown={(event) => {
          event.preventDefault();
          onPick(index);
        }}
      >
        <span className={option.kind === "session" ? "mention-name session" : "mention-name"}>{name}</span>
        {detail ? <span className="mention-detail">{detail}</span> : null}
      </button>
    </li>
  );
});
