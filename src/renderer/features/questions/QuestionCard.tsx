import { useEffect, useRef, useState } from "react";
import type { AgentQuestion } from "../../../shared/agentQuestion";
import type { AgentQuestionReply } from "../../../shared/agentQuestionReply";
import { questionAnswered } from "../../../shared/questionAnswered";
import { contentFromDraft } from "./contentFromDraft";
import { fieldHeading } from "./fieldHeading";
import { fieldOptions } from "./fieldOptions";
import { handleQuestionKeyDown } from "./handleQuestionKeyDown";
import type { QuestionDraft } from "./QuestionDraft";
import { QuestionInput } from "./QuestionInput";
import { QuestionOptions } from "./QuestionOptions";
import "../permissions/permissionBar.css";
import "./questionCard.css";

/** An editable field outside the card that holds text: the user is typing there, so the card leaves focus alone. */
function typingElsewhere(card: HTMLElement | null): boolean {
  const active = document.activeElement;
  const editable = active instanceof HTMLTextAreaElement || active instanceof HTMLInputElement;
  return editable && !card?.contains(active) && active.value.trim() !== "";
}

/**
 * The question a session waits on, one field per step. Picking a lone question's option answers it.
 * Skip tells the agent the user passed.
 */
export function QuestionCard({ sessionId, question }: { sessionId: string; question: AgentQuestion }) {
  const { fields } = question;
  const approval = question.kind === "workflowApproval";
  const label = approval ? "Workflow approval" : "Agent question";
  const [step, setStep] = useState(0);
  const [draft, setDraft] = useState<QuestionDraft>({});
  const [busy, setBusy] = useState(false);
  const cardRef = useRef<HTMLDivElement>(null);
  const field = fields[step]!;
  const last = step === fields.length - 1;
  const lone = fields.length === 1;
  const options = fieldOptions(field);
  const ready = questionAnswered(fields, contentFromDraft(fields, draft));
  const heading = fieldHeading(field, question.message);

  useEffect(() => {
    if (typingElsewhere(cardRef.current)) return;
    cardRef.current?.querySelector<HTMLElement>("[data-question-focus]")?.focus();
  }, [step]);

  const send = async (reply: AgentQuestionReply) => {
    setBusy(true);
    const answered = await window.birdsong.answerQuestion(sessionId, question.requestId, reply).catch(() => false);
    // An answered question leaves the session; a stale one stays until the session list catches up.
    if (!answered) setBusy(false);
  };
  const submit = (next: QuestionDraft) => {
    const content = contentFromDraft(fields, next);
    if (questionAnswered(fields, content)) void send({ action: "accept", content });
  };
  const advance = (next: QuestionDraft) => (last ? submit(next) : setStep(step + 1));
  const choose = (value: string) => {
    if (field.multiple) {
      const selected = draft[field.key];
      const picks = Array.isArray(selected) ? selected : [];
      const updated = picks.includes(value) ? picks.filter((pick) => pick !== value) : [...picks, value];
      setDraft({ ...draft, [field.key]: updated });
      return;
    }
    const next = { ...draft, [field.key]: value, ...(field.otherKey ? { [field.otherKey]: "" } : {}) };
    setDraft(next);
    if (lone) submit(next);
    else if (!last) setStep(step + 1);
  };
  const typeOther = (text: string) => {
    if (!field.otherKey) return;
    setDraft({ ...draft, [field.otherKey]: text, ...(field.multiple ? {} : { [field.key]: undefined }) });
  };
  // A lone pick-one question answers on click; everything else needs the button.
  const needsButton = !(lone && options && !field.multiple && !field.otherKey);

  return (
    <div
      className="permission-bar question-card"
      role="group"
      aria-label={label}
      ref={cardRef}
      onKeyDown={(event) => handleQuestionKeyDown(event, choose)}
    >
      <div className="question-card-header">
        <strong>{label}</strong>
        {heading.chip ? <span className="question-card-chip">{heading.chip}</span> : null}
        {lone ? null : <span className="question-card-step">{step + 1} of {fields.length}</span>}
      </div>
      <div className="question-card-prompt">{heading.prompt}</div>
      {heading.context ? <div className="question-card-context">{heading.context}</div> : null}
      {options ? (
        <QuestionOptions
          field={field}
          draft={draft}
          disabled={busy}
          onChoose={choose}
          onTypeOther={typeOther}
          onEnter={() => advance(draft)}
        />
      ) : (
        <QuestionInput
          field={field}
          draft={draft}
          disabled={busy}
          onChange={(patch) => setDraft({ ...draft, ...patch })}
          onEnter={() => advance(draft)}
        />
      )}
      {(!approval || step > 0 || needsButton) && (
        <div className="question-card-actions">
          {!approval && (
            <button type="button" className="btn" disabled={busy} onClick={() => void send({ action: "decline" })}>
              Skip
            </button>
          )}
          <span className="question-card-spacer" />
          {step > 0 ? (
            <button type="button" className="btn" disabled={busy} onClick={() => setStep(step - 1)}>
              Back
            </button>
          ) : null}
          {needsButton ? (
            <button
              type="button"
              className="btn primary"
              disabled={busy || (last && !ready)}
              onClick={() => advance(draft)}
            >
              {last ? "Submit" : "Next"}
            </button>
          ) : null}
        </div>
      )}
    </div>
  );
}
