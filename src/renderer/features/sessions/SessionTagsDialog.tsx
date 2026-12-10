import { useRef, useState, type FormEvent } from "react";
import { hasTag } from "../../../shared/hasTag";
import { ipcErrorMessage } from "../../../shared/ipcErrorMessage";
import type { Session } from "../../../shared/session";
import { tagsInUse } from "../../../shared/tabNav/tagsInUse";
import { Modal } from "../modals/Modal";
import "./sessionTagsDialog.css";

/** Adds and removes a session's tags, saving each change at once. It suggests the tags other `sessions` have. */
export function SessionTagsDialog({ session, sessions, onDismiss }: {
  session: Session;
  sessions: Session[];
  onDismiss: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const field = useRef<HTMLInputElement>(null);
  const [text, setText] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const tags = session.tags ?? [];
  const typed = text.trim().toLowerCase();
  const suggestions = tagsInUse(sessions).filter((tag) => !hasTag(tags, tag) && tag.toLowerCase().includes(typed));

  /** Returns whether the new list was saved. */
  const save = async (next: string[]): Promise<boolean> => {
    field.current?.focus();
    if (saving) return false;
    setSaving(true);
    setError("");
    try {
      await window.birdsong.setSessionTags(session.id, next);
      return true;
    } catch (error) {
      setError(ipcErrorMessage(error));
      return false;
    } finally {
      setSaving(false);
    }
  };

  const add = async (tag: string): Promise<boolean> => {
    const saved = await save([...tags, tag]);
    if (saved) setText("");
    return saved;
  };

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (typed) void add(text);
    else dialog.current?.close();
  };

  // Done keeps a tag that was typed but not entered.
  const finish = async () => {
    if (!typed || await add(text)) dialog.current?.close();
  };

  return (
    <Modal ref={dialog} className="tags-dialog" aria-labelledby="tags-title" initialFocusRef={field} onClose={onDismiss}>
      <form className="modal" onSubmit={submit}>
        <h2 id="tags-title">Tags</h2>
        {tags.length > 0 && (
          <ul className="tags-list" aria-label="Tags">
            {tags.map((tag) => (
              <li key={tag.toLowerCase()}>
                <span title={tag}>{tag}</span>
                <button type="button" aria-label={`Remove ${tag}`} data-tooltip="Remove"
                  onClick={() => void save(tags.filter((item) => item !== tag))}>×</button>
              </li>
            ))}
          </ul>
        )}
        <label>
          Add a tag
          <input ref={field} type="text" value={text} maxLength={40} spellCheck={false} autoComplete="off"
            onChange={(event) => setText(event.target.value)} />
        </label>
        {suggestions.length > 0 && (
          <div className="tags-suggestions" role="group" aria-label="Tags in use">
            {suggestions.map((tag) => (
              <button key={tag.toLowerCase()} type="button" className="btn" title={tag} onClick={() => void add(tag)}>
                {tag}
              </button>
            ))}
          </div>
        )}
        {error && <p className="tags-error" role="alert">{error}</p>}
        <div className="tags-actions">
          <button type="button" className="btn primary" onClick={() => void finish()}>Done</button>
        </div>
      </form>
    </Modal>
  );
}
