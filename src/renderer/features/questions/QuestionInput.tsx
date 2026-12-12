import type { KeyboardEvent } from "react";
import type { AgentQuestionField } from "../../../shared/agentQuestionField";
import type { QuestionDraft } from "./QuestionDraft";

interface Props {
  field: AgentQuestionField;
  draft: QuestionDraft;
  disabled: boolean;
  onChange: (patch: QuestionDraft) => void;
  /** Enter, without Shift: move on or submit. */
  onEnter: () => void;
}

/** A typed answer: text, where Shift+Enter adds a line, or a number. */
export function QuestionInput({ field, draft, disabled, onChange, onEnter }: Props) {
  const value = draft[field.key];
  const text = typeof value === "string" ? value : "";
  const onKeyDown = (event: KeyboardEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    if (event.key !== "Enter" || event.shiftKey || event.nativeEvent.isComposing) return;
    event.preventDefault();
    if (!event.repeat) onEnter();
  };
  if (field.kind === "text") {
    return (
      <textarea
        className="question-input"
        rows={2}
        value={text}
        disabled={disabled}
        data-question-focus=""
        onChange={(event) => onChange({ [field.key]: event.target.value })}
        onKeyDown={onKeyDown}
      />
    );
  }
  return (
    <input
      className="question-input"
      type="number"
      step={field.kind === "integer" ? 1 : "any"}
      value={text}
      disabled={disabled}
      data-question-focus=""
      onChange={(event) => onChange({ [field.key]: event.target.value })}
      onKeyDown={onKeyDown}
    />
  );
}
