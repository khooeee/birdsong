import { useRef, useState } from "react";
import { errorMessage } from "../../../shared/errorMessage";
import { githubPullRequest } from "../../../shared/githubPullRequest";
import { Modal } from "../modals/Modal";
import "./sessionPullRequestLinks.css";

export function SessionPullRequestLinks({ sessionId, urls }: { sessionId: string; urls?: string[] }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [removing, setRemoving] = useState(false);
  const [error, setError] = useState("");
  const links = (urls ?? []).flatMap((url) => githubPullRequest(url) ?? []);
  const first = links[0];

  async function remove(url: string) {
    setRemoving(true);
    setError("");
    try {
      await window.birdsong.removeSessionPullRequest(sessionId, url);
    } catch (error) {
      setError(errorMessage(error));
    } finally {
      setRemoving(false);
    }
  }

  return (
    <>
      {first && (
        <div className="session-pr-links">
          <a href={first.url} target="_blank" rel="noopener noreferrer" title={first.url}>{first.label}</a>
          <button type="button" className="session-pr-manage" aria-haspopup="dialog"
            aria-label="Manage pull requests" onClick={() => dialog.current?.showModal()}>
            {links.length > 1 ? `+${links.length - 1} more` : "Manage"}
          </button>
        </div>
      )}
      <Modal ref={dialog} className="session-pr-dialog" aria-labelledby="session-pr-title"
        openOnMount={false} dismissDisabled={removing} onClose={() => setError("")}>
        <div className="modal">
          <h2 id="session-pr-title">Pull requests</h2>
          {links.length ? (
            <ul className="session-pr-list">
              {links.map((pr) => (
                <li key={pr.url}>
                  <a href={pr.url} target="_blank" rel="noopener noreferrer" title={pr.url}>{pr.label}</a>
                  <button type="button" className="btn" disabled={removing} aria-label={`Remove ${pr.label}`}
                    onClick={() => void remove(pr.url)}>Remove</button>
                </li>
              ))}
            </ul>
          ) : <p>No pull requests in this session.</p>}
          {error && <p role="alert">{error}</p>}
          <button type="button" className="btn session-pr-done" autoFocus
            onClick={() => dialog.current?.close()}>Done</button>
        </div>
      </Modal>
    </>
  );
}
