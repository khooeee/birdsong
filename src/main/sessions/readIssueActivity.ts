import { githubIssue } from "../../shared/githubIssue";
import { runCli } from "../shellEnv/runCli";
import { describeIssueChanges } from "./describeIssueChanges";
import { ISSUE_TIMELINE_QUERY } from "./issueTimelineQuery";
import type { IssueTimelineItem } from "./IssueTimelineItem";

type Issue = {
  updatedAt: string;
  timelineItems: { updatedAt: string; filteredCount: number; nodes: (IssueTimelineItem | null)[] };
};

/** `gh` also fails when only part of the issue is off limits, such as a mention in a private repository. Use the rest. */
function issueIn(stdout: string): Issue | undefined {
  try {
    return (JSON.parse(stdout) as { data?: { repository?: { issue?: Issue } } }).data?.repository?.issue;
  } catch {
    return undefined;
  }
}

/**
 * When the issue last changed and, given the change a snooze saw, what changed since, if anything did.
 *
 * Neither of GitHub's times is enough alone. Editing the description or a comment updates the issue but adds nothing to
 * its timeline. A mention from a commit, issue or PR can add to the timeline without updating the issue.
 */
export async function readIssueActivity(url: string, seenAt?: string): Promise<{ changedAt: string; changes?: string }> {
  const issue = githubIssue(url);
  if (!issue) throw new Error("Enter a GitHub issue URL.");
  // Times are in whole seconds and `since` includes its own, so start after the change already seen.
  const since = seenAt && new Date(Date.parse(seenAt) + 1000).toISOString();
  const { stdout, stderr } = await runCli("gh", [
    "api", "graphql", "--hostname", "github.com", "-f", `query=${ISSUE_TIMELINE_QUERY}`,
    "-f", `owner=${issue.owner}`, "-f", `repo=${issue.repo}`, "-F", `number=${issue.number}`,
    ...(since ? ["-f", `since=${since}`] : []),
  ], 15_000, { GH_PROMPT_DISABLED: "1" });
  const found = issueIn(stdout);
  if (!found) throw new Error(stderr.trim() || "GitHub could not load this issue.");
  const { updatedAt, timelineItems: { updatedAt: timelineAt, filteredCount, nodes } } = found;
  const changedAt = Date.parse(timelineAt) > Date.parse(updatedAt) ? timelineAt : updatedAt;
  if (!seenAt) return { changedAt };
  const edited = Date.parse(updatedAt) > Date.parse(seenAt) ? "edited" : undefined;
  return { changedAt, changes: describeIssueChanges(nodes.filter((node) => node !== null), filteredCount) ?? edited };
}
