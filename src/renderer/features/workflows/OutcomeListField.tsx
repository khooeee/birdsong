import { useId, useState } from "react";
import { hasTag } from "../../../shared/hasTag";
import "../sessions/sessionTagsDialog.css";

/** The outcomes an agent picks from when it ends a prompt. Enter, a comma or leaving the field adds one. */
export function OutcomeListField({ outcomes, disabled, onChange }: {
  outcomes: string[];
  disabled: boolean;
  onChange: (outcomes: string[]) => void;
}) {
  const id = useId();
  const [text, setText] = useState("");
  const add = () => {
    const name = text.trim();
    if (name && !hasTag(outcomes, name)) onChange([...outcomes, name]);
    setText("");
  };
  return (
    <div className="workflow-outcomes">
      <label htmlFor={id}>Allowed outcomes (optional)</label>
      {outcomes.length > 0 && (
        <ul className="tags-list" aria-label="Outcomes">
          {outcomes.map((outcome) => (
            <li key={outcome}>
              <span title={outcome}>{outcome}</span>
              <button type="button" disabled={disabled} aria-label={`Remove ${outcome}`}
                onClick={() => onChange(outcomes.filter((other) => other !== outcome))}>×</button>
            </li>
          ))}
        </ul>
      )}
      <input id={id} value={text} disabled={disabled} spellCheck={false} maxLength={40} placeholder="Type one, then press Enter"
        onChange={(event) => setText(event.target.value)}
        onBlur={add}
        onKeyDown={(event) => {
          if ((event.key !== "Enter" && event.key !== ",") || event.nativeEvent.isComposing) return;
          event.preventDefault();
          add();
        }} />
      <p className="crons-hint">If you add any outcomes, the agent must pick one when it’s done with this step. The next If step, or a Repeat step wrapping this step, can check it.</p>
    </div>
  );
}
