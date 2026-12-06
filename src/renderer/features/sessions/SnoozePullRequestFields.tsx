import { useEffect, useState } from "react";
import { githubPullRequest } from "../../../shared/githubPullRequest";
import { ModalSelect } from "../modals/ModalSelect";
import { transcriptPullRequests } from "../../../shared/transcriptPullRequests";

export function SnoozePullRequestFields({ sessionId, previousUrl, selectedPr, onSelectPr, url, onChangeUrl, disabled }: {
  sessionId: string;
  previousUrl?: string;
  selectedPr: string | undefined;
  onSelectPr: (url: string) => void;
  url: string;
  onChangeUrl: (url: string) => void;
  disabled: boolean;
}) {
  const [links, setLinks] = useState<ReturnType<typeof transcriptPullRequests>>([]);

  useEffect(() => {
    let cancelled = false;
    void window.birdsong.getTranscript(sessionId).then((turns) => {
      if (!cancelled) setLinks(transcriptPullRequests(turns));
    }).catch(() => {
      // The URL field also works when the transcript is unavailable.
    });
    return () => { cancelled = true; };
  }, [sessionId]);

  const current = githubPullRequest(previousUrl);
  const options = current && !links.some((pr) => pr.url === current.url) ? [current, ...links] : links;
  const selected = selectedPr ?? options[0]?.url ?? "";
  const preview = githubPullRequest(selected || url);

  return (
    <>
      {options.length > 0 && (
        <label>
          Pull request
          <ModalSelect name={selected ? "pullRequestUrl" : undefined} value={selected} disabled={disabled}
            onChange={(event) => onSelectPr(event.target.value)}>
            {options.map((pr) => <option key={pr.url} value={pr.url}>{pr.label}</option>)}
            <option value="">Paste a URL…</option>
          </ModalSelect>
        </label>
      )}
      {!selected && (
        <label>
          GitHub pull request URL
          <input name="pullRequestUrl" type="url" placeholder="https://github.com/owner/repo/pull/123"
            value={url} required disabled={disabled} onChange={(event) => {
              onSelectPr("");
              onChangeUrl(event.target.value);
            }} />
        </label>
      )}
      {preview && (
        <a className="snooze-pr-link" href={preview.url} target="_blank" rel="noopener noreferrer">Open URL</a>
      )}
    </>
  );
}
