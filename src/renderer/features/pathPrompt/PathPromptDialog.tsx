import { useRef, useState, type FormEvent } from "react";
import { Modal } from "../modals/Modal";
import type { PathQuestion } from "./pathPrompt";
import "./pathPrompt.css";

export function PathPromptDialog({ question, onAnswer }: {
  question: PathQuestion;
  onAnswer: (path: string | null) => void;
}) {
  const field = useRef<HTMLInputElement>(null);
  const [path, setPath] = useState(question.value);
  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (path.trim()) onAnswer(path.trim());
  };

  return (
    <Modal className="path-prompt" aria-labelledby="path-prompt-title" initialFocusRef={field} onClose={() => onAnswer(null)}>
      <form className="modal" onSubmit={submit}>
        <h2 id="path-prompt-title">{question.title}</h2>
        <label>
          {question.label}
          <input ref={field} value={path} spellCheck={false} autoComplete="off" placeholder="/path/to/project"
            onChange={(event) => setPath(event.target.value)} />
        </label>
        <div className="path-prompt-actions">
          <button type="button" className="btn" onClick={() => onAnswer(null)}>Cancel</button>
          <button type="submit" className="btn primary" disabled={!path.trim()}>{question.action}</button>
        </div>
      </form>
    </Modal>
  );
}
