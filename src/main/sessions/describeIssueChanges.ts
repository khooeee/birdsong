import type { IssueTimelineItem } from "./IssueTimelineItem";

const SHOWN = 4;
// GitHub shows none of these on the issue: someone subscribed, or a comment already listed named them.
const HIDDEN = new Set(["MentionedEvent", "SubscribedEvent", "UnsubscribedEvent"]);

function describe(item: IssueTimelineItem): string {
  switch (item.__typename) {
    case "IssueComment": return item.author ? `comment by ${item.author.login}` : "new comment";
    case "LabeledEvent": return `labeled ${item.label?.name ?? ""}`.trim();
    case "UnlabeledEvent": return `unlabeled ${item.label?.name ?? ""}`.trim();
    case "AssignedEvent": return `assigned ${item.assignee?.login ?? ""}`.trim();
    case "UnassignedEvent": return `unassigned ${item.assignee?.login ?? ""}`.trim();
    case "ReferencedEvent": return "mentioned in a commit";
    case "ProjectV2ItemStatusChangedEvent": return "moved in a project";
    case "CrossReferencedEvent": {
      const { repository, number } = item.source ?? {};
      return repository && number ? `mentioned in ${repository.nameWithOwner}#${number}` : "mentioned";
    }
    // "ClosedEvent" reads "closed", "RenamedTitleEvent" reads "renamed title".
    default: return item.__typename.replace(/Event$|V2/g, "").replace(/([a-z])([A-Z])/g, "$1 $2").toLowerCase();
  }
}

/**
 * What changed on an issue, oldest first, as "comment by alice, labeled bug"; undefined when nothing anyone sees did.
 * `count` is how many changes there were, including any older than `items`.
 */
export function describeIssueChanges(items: readonly IssueTimelineItem[], count: number): string | undefined {
  const phrases = [...new Set(items.filter((item) => !HIDDEN.has(item.__typename)).map(describe))];
  if (!phrases.length) return undefined;
  const more = Math.max(0, phrases.length - SHOWN) + Math.max(0, count - items.length);
  const shown = phrases.slice(0, SHOWN).join(", ");
  return more ? `${shown} and ${more} more` : shown;
}
