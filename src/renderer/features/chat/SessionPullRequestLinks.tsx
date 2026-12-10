import { useRef, useState } from "react";
import { errorMessage } from "../../../shared/errorMessage";
import { githubPullRequest } from "../../../shared/githubPullRequest";
import { onEditContextMenu } from "../copy/onEditContextMenu";
import { Modal } from "../modals/Modal";
import "./sessionPullRequestLinks.css";

const visibleLimit = 3;

export function SessionPullRequestLinks({ sessionId, urls }: { sessionId: string; urls?: string[] }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [url, setUrl] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const links = (urls ?? []).flatMap((url) => githubPullRequest(url) ?? []);
  const overflow = links.length - visibleLimit;

  async function edit(action: "add" | "remove", url: string) {
    if (saving) return;
    setSaving(true);
    setError("");
    try {
      if (action === "add") {
        await window.birdsong.addSessionPullRequest(sessionId, url);
        setUrl("");
      } else {
        await window.birdsong.removeSessionPullRequest(sessionId, url);
      }
    } catch (error) {
      setError(errorMessage(error));
    } finally {
      setSaving(false);
    }
  }

  return (
    <>
      <div className="session-pr-links">
        {links.slice(0, visibleLimit).map((pr) => (
          <a key={pr.url} href={pr.url} target="_blank" rel="noopener noreferrer" title={pr.label} aria-label={pr.label}
            onContextMenu={onEditContextMenu}>
            <span>{pr.label.slice(0, pr.label.lastIndexOf("#"))}</span>#{pr.number}
          </a>
        ))}
        <button type="button" className="session-pr-manage" aria-haspopup="dialog"
          aria-label={links.length ? "Manage pull requests" : "Add pull request"}
          onClick={() => dialog.current?.showModal()}>
          {overflow > 0 ? `+${overflow} more` : links.length ? "Manage" : "Add PR link"}
        </button>
      </div>
      <Modal ref={dialog} className="session-pr-dialog" aria-labelledby="session-pr-title"
        openOnMount={false} dismissDisabled={saving} onClose={() => { setUrl(""); setError(""); }}>
        <div className="modal">
          <h2 id="session-pr-title">Pull requests</h2>
          <form className="session-pr-add" onSubmit={(event) => {
            event.preventDefault();
            void edit("add", url);
          }}>
            <label>
              GitHub pull request URL
              <input type="url" placeholder="https://github.com/owner/repo/pull/123"
                value={url} onChange={(event) => setUrl(event.target.value)}
                readOnly={saving} autoFocus required />
            </label>
            <button type="submit" className="btn primary" disabled={saving || !url.trim()}>Add</button>
          </form>
          {links.length > 0 && (
            <ul className="session-pr-list">
              {links.map((pr) => (
                <li key={pr.url}>
                  <a href={pr.url} target="_blank" rel="noopener noreferrer" title={pr.url}>{pr.label}</a>
                  <button type="button" className="btn" disabled={saving} aria-label={`Remove ${pr.label}`}
                    onClick={() => void edit("remove", pr.url)}>Remove</button>
                </li>
              ))}
            </ul>
          )}
          {error && <p role="alert">{error}</p>}
          <button type="button" className="btn session-pr-done" disabled={saving}
            onClick={() => dialog.current?.close()}>Done</button>
        </div>
      </Modal>
    </>
  );
}
