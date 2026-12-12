import type { AgentQuestionField } from "../../../shared/agentQuestionField";
import { fieldOptions } from "./fieldOptions";
import type { QuestionDraft } from "./QuestionDraft";

interface Props {
  field: AgentQuestionField;
  draft: QuestionDraft;
  disabled: boolean;
  /** Merge `patch` into the draft; `picked` when the user chose a single answer, so the card can move on. */
  onChoose: (patch: QuestionDraft, picked: boolean) => void;
  /** Enter in the Other box. */
  onEnter: () => void;
}

/** A question's options as numbered rows, with an Other box when the agent takes the user's own words. */
export function QuestionOptions({ field, draft, disabled, onChoose, onEnter }: Props) {
  const options = fieldOptions(field) ?? [];
  const value = draft[field.key];
  const picked = Array.isArray(value) ? value : value === undefined ? [] : [value];
  const other = field.otherKey ? draft[field.otherKey] : undefined;
  const otherText = typeof other === "string" ? other : "";
  const focusIndex = Math.max(0, options.findIndex((option) => picked.includes(option.value)));

  const choose = (choice: string) => {
    if (field.multiple) {
      const next = picked.includes(choice) ? picked.filter((item) => item !== choice) : [...picked, choice];
      onChoose({ [field.key]: next }, false);
    } else {
      onChoose({ [field.key]: choice, ...(field.otherKey ? { [field.otherKey]: "" } : {}) }, true);
    }
  };
  const type = (text: string) => {
    // A single answer is either an option or the user's own words, so typing clears the pick.
    onChoose({ [field.otherKey!]: text, ...(field.multiple ? {} : { [field.key]: undefined }) }, false);
  };

  return (
    <div className="question-options" role={field.multiple ? "group" : "radiogroup"}>
      {options.map((option, index) => {
        const selected = picked.includes(option.value);
        return (
          <button
            key={option.value}
            type="button"
            role={field.multiple ? "checkbox" : "radio"}
            aria-checked={selected}
            className={selected ? "question-option selected" : "question-option"}
            disabled={disabled}
            data-question-choice=""
            data-question-focus={index === focusIndex ? "" : undefined}
            onClick={() => choose(option.value)}
          >
            <span className="question-option-key">{index < 9 ? index + 1 : ""}</span>
            <span className="question-option-text">
              <span className="question-option-label">{option.label}</span>
              {option.description ? <span className="question-option-description">{option.description}</span> : null}
            </span>
          </button>
        );
      })}
      {field.otherKey ? (
        <label className={otherText.trim() ? "question-option question-other selected" : "question-option question-other"}>
          <span className="question-option-key">{options.length < 9 ? options.length + 1 : ""}</span>
          <input
            type="text"
            value={otherText}
            placeholder="Other…"
            disabled={disabled}
            data-question-choice=""
            onChange={(event) => type(event.target.value)}
            onKeyDown={(event) => {
              if (event.key !== "Enter" || event.nativeEvent.isComposing) return;
              event.preventDefault();
              if (!event.repeat && otherText.trim()) onEnter();
            }}
          />
        </label>
      ) : null}
    </div>
  );
}
