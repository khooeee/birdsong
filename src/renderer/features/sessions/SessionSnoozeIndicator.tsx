import { githubPullRequest } from "../../../shared/githubPullRequest";
import type { PullRequestSnooze } from "../../../shared/pullRequestSnooze";
import { LineIcon } from "../icons/LineIcon";

export function SessionSnoozeIndicator({ until, pullRequest }: { until?: number; pullRequest?: PullRequestSnooze }) {
  const pr = githubPullRequest(pullRequest?.url);
  const time = until === undefined ? undefined :
    new Date(until).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" });
  if (!pr && !time) return null;
  const reason = pullRequest?.condition === "approval" ? "approval" : "checks";
  const label = pr ? `Waiting for ${reason} on ${pr.label}` : `Snoozed until ${time}`;
  return (
    <span className="rail-snooze" role="status" aria-label={label} data-tooltip={label} data-tooltip-side="right">
      <LineIcon size={16}>
        {pr ? (
          <>
            <circle cx="6" cy="18" r="2" />
            <circle cx="6" cy="6" r="2" />
            <circle cx="18" cy="18" r="2" />
            <path d="M6 8v8m12 0V9a3 3 0 0 0-3-3h-3m2-2-2 2 2 2" />
          </>
        ) : (
          <>
            <circle cx="12" cy="13" r="8" />
            <path d="M12 9v4l2.5 1.5M5 3 2 6M19 3l3 3M6.5 19l-2 2M17.5 19l2 2" />
          </>
        )}
      </LineIcon>
    </span>
  );
}
