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
      <label htmlFor={id}>Ends as (optional)</label>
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
      <input id={id} value={text} disabled={disabled} spellCheck={false} maxLength={40} placeholder="approved, changes_needed"
        onChange={(event) => setText(event.target.value)}
        onBlur={add}
        onKeyDown={(event) => {
          if ((event.key !== "Enter" && event.key !== ",") || event.nativeEvent.isComposing) return;
          event.preventDefault();
          add();
        }} />
    </div>
  );
}
