import "../chat/slashCommandMenu.css";
import { MentionMenuRow } from "./MentionMenuRow";
import type { MentionOption } from "./MentionOption";
import "./mentionMenu.css";

/** The `@` suggestions above the composer, in the slash-command menu's place and style. */
export function MentionMenu({
  options,
  activeIndex,
  onPick,
}: {
  options: MentionOption[];
  activeIndex: number;
  onPick: (index: number) => void;
}) {
  return (
    <ul className="slash-command-menu" role="listbox" aria-label="Mention a file, folder or session">
      {options.map((option, index) => (
        <MentionMenuRow
          key={option.kind === "session" ? `session:${option.session.id}` : `path:${option.entry.path}`}
          index={index}
          option={option}
          active={index === activeIndex}
          onPick={onPick}
        />
      ))}
    </ul>
  );
}
