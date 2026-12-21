/** One change on an issue's timeline, with the fields `ISSUE_TIMELINE_QUERY` asks for. */
export interface IssueTimelineItem {
  __typename: string;
  author?: { login: string } | null;
  label?: { name: string } | null;
  assignee?: { login?: string } | null;
  source?: { number?: number; repository?: { nameWithOwner: string } } | null;
}
