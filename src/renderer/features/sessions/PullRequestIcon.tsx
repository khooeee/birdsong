import { LineIcon } from "../icons/LineIcon";
import type { SessionPullRequest } from "../../../shared/sessionPullRequest";

/** Pull request glyph by state: open (arrow into the base), draft (dashed), merged (branch joins), closed (cross). */
export function PullRequestIcon({ state }: { state: SessionPullRequest["state"] }) {
  if (state === "merged") {
    return (
      <LineIcon>
        <circle cx="6" cy="6" r="2.5" />
        <circle cx="6" cy="18" r="2.5" />
        <circle cx="18" cy="15" r="2.5" />
        <path d="M6 8.5v7M6 8.5a6.5 6.5 0 0 0 6.5 6.5h3" />
      </LineIcon>
    );
  }
  return (
    <LineIcon>
      <circle cx="6" cy="6" r="2.5" />
      <circle cx="6" cy="18" r="2.5" />
      <circle cx="18" cy="18" r="2.5" />
      <path d="M6 8.5v7" />
      {state === "open" && <path d="M18 15.5V10a3 3 0 0 0-3-3h-4M13 4.5 10.5 7 13 9.5" />}
      {state === "draft" && <path d="M18 12.5v-1M18 7.5v-1" />}
      {state === "closed" && <path d="M18 15.5V11M15.5 3.5l5 5M20.5 3.5l-5 5" />}
    </LineIcon>
  );
}
