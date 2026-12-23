import { CHECKS_AND_COMMENTS_ROUNDS } from "../../shared/checksAndCommentsRounds";
import { githubPullRequest } from "../../shared/githubPullRequest";
import type { ReviewThread } from "./readUnresolvedReviewThreads";

/** Long comments are cut; the agent can open the thread for the rest. */
const MAX_BODY = 600;

function threadLine({ id, path, line, author, body, url }: ReviewThread, index: number): string {
  const text = body.trim().replace(/\s+/g, " ");
  const quote = text.length > MAX_BODY ? `${text.slice(0, MAX_BODY)}…` : text;
  return `${index + 1}. ${line ? `${path}:${line}` : path} by @${author} (thread ${id}, ${url}): ${quote}`;
}

/** The prompt a checks & comments snooze sends for one fix round. */
export function checksAndCommentsPrompt(url: string, round: number, failed: boolean, threads: ReviewThread[]): string {
  const parts = [
    `Birdsong snooze, round ${round} of ${CHECKS_AND_COMMENTS_ROUNDS}: get ${url} to passing checks with every review ` +
      "thread resolved.",
  ];
  if (failed) parts.push(`Checks failed on the latest commit. Run \`gh pr checks ${url}\` to see which, then fix them.`);
  if (threads.length) {
    parts.push(`Unresolved review threads (${threads.length}):\n${threads.map(threadLine).join("\n")}`);
    parts.push(
      "For each thread, make the change, or reply on the thread saying why not. Then resolve it, for example with " +
        `\`gh api graphql --hostname ${githubPullRequest(url)?.host ?? "github.com"} ` +
        "-f query='mutation { resolveReviewThread(input: {threadId: \"<thread>\"}) { thread { isResolved } } }'`.",
    );
  }
  parts.push("Commit and push your fixes to the PR's branch. Birdsong checks the PR again when you finish this turn.");
  return parts.join("\n\n");
}
