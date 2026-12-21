import { githubIssue } from "../../../shared/githubIssue";

/** The issue a snooze waits on to change, with a link to open it once the URL is valid. */
export function SnoozeIssueField({ url, onChange, disabled }: {
  url: string;
  onChange: (url: string) => void;
  disabled: boolean;
}) {
  const issue = githubIssue(url);
  return (
    <>
      <label>
        GitHub issue URL
        <input name="issueUrl" type="url" placeholder="https://github.com/owner/repo/issues/123"
          value={url} required disabled={disabled} onChange={(event) => onChange(event.target.value)} />
      </label>
      {issue && <a className="snooze-pr-link" href={issue.url} target="_blank" rel="noopener noreferrer">Open URL</a>}
    </>
  );
}
