/**
 * An issue's last update, its timeline's, and what happened on it since `$since`. The timeline fields name who or what
 * each change touched; other kinds are named from their type. `totalCount` would ignore `since`; `filteredCount` doesn't.
 */
export const ISSUE_TIMELINE_QUERY = `query($owner: String!, $repo: String!, $number: Int!, $since: DateTime) {
  repository(owner: $owner, name: $repo) {
    issue(number: $number) {
      updatedAt
      timelineItems(since: $since, last: 50) {
        updatedAt
        filteredCount
        nodes {
          __typename
          ... on IssueComment { author { login } }
          ... on LabeledEvent { label { name } }
          ... on UnlabeledEvent { label { name } }
          ... on AssignedEvent { assignee { ... on Actor { login } } }
          ... on UnassignedEvent { assignee { ... on Actor { login } } }
          ... on CrossReferencedEvent {
            source {
              ... on Issue { number repository { nameWithOwner } }
              ... on PullRequest { number repository { nameWithOwner } }
            }
          }
        }
      }
    }
  }
}`;
