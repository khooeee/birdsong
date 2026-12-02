import type { SessionPullRequest } from "../../../shared/sessionPullRequest";
import { PullRequestIcon } from "./PullRequestIcon";
import { pullRequestLabel } from "./pullRequestLabel";
import "./sessionPullRequests.css";

/** One icon per linked pull request: its shape is the PR state, its color the CI status. Click opens it on GitHub. */
export function SessionPullRequests({ pullRequests }: { pullRequests: SessionPullRequest[] }) {
  return (
    <span className="rail-prs">
      {pullRequests.map((pr) => {
        const label = pullRequestLabel(pr);
        return (
          <a
            key={pr.url}
            className={`rail-pr ${pr.state} ${pr.checks ?? ""}`}
            href={pr.url}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={label}
            data-tooltip={label}
            data-tooltip-side="right"
            onClick={(event) => event.stopPropagation()}
            onDoubleClick={(event) => event.stopPropagation()}
          >
            <PullRequestIcon state={pr.state} />
          </a>
        );
      })}
    </span>
  );
}
