import { githubPullRequest } from "../../../shared/githubPullRequest";
import { ModalSelect } from "../modals/ModalSelect";

export function SnoozePullRequestFields({ urls, selectedPr, onSelectPr, url, onChangeUrl, disabled }: {
  urls: string[] | undefined;
  selectedPr: string | undefined;
  onSelectPr: (url: string) => void;
  url: string;
  onChangeUrl: (url: string) => void;
  disabled: boolean;
}) {
  const links = (urls ?? []).flatMap((url) => githubPullRequest(url) ?? []);
  const selected = selectedPr ?? "";
  const preview = githubPullRequest(selected || url);

  return (
    <>
      {links.length > 0 && (
        <label>
          Pull request
          <ModalSelect name={selected ? "pullRequestUrl" : undefined} value={selected} disabled={disabled}
            onChange={(event) => onSelectPr(event.target.value)}>
            {links.map((pr) => <option key={pr.url} value={pr.url}>{pr.label}</option>)}
            <option value="">Paste a URL…</option>
          </ModalSelect>
        </label>
      )}
      {!selected && (
        <label>
          GitHub pull request URL
          <input name="pastedPullRequestUrl" type="url" placeholder="https://github.com/owner/repo/pull/123"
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
