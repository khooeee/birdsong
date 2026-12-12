/** The key is also the existing workflow "until" or saved PR condition. The public type is used by clients and settings. */
function github<K extends string>(
  key: K, label: string, name: string, description: string, outcomes: readonly string[],
) {
  return {
    key, type: `github.${key}`, kind: "pullRequest", label, name, description,
    inputs: { url: "GitHub pull request URL" },
    workflow: { label, outcomes },
  } as const;
}

export const SNOOZE_TYPES = [
  {
    key: "manual", type: "manual", kind: "manual", label: "I wake it",
    description: "Wait for an explicit group wake.",
    inputs: { group: "Name of the group to wake" }, workflow: null,
  },
  {
    key: "time", type: "time", kind: "time", label: "a specific time",
    description: "Give exactly one of at or inMinutes.",
    inputs: { at: "Future ISO 8601 date and time, local if no offset", inMinutes: "Positive number of minutes from now" },
    workflow: { label: "some time passes", outcomes: [] },
  },
  {
    key: "session", type: "session", kind: "session", label: "another session finishes",
    description: "Wait for running and queued turns. Wakes immediately if idle, without a prompt if closed.",
    inputs: { afterSessionId: "Another Birdsong session's id" }, workflow: null,
  },
  github("checks", "GitHub PR checks finish", "checks", "Wait for checks on the latest commit.",
    ["passed", "failed", "merged", "closed"]),
  github("approval", "GitHub PR is approved", "approval", "Wait for approval.", ["approved", "merged", "closed"]),
  github("merge", "GitHub PR is merged/closed", "merge", "Wait until merged or closed.", ["merged", "closed"]),
  github("commitStatus", "GitHub commit status changes", "commit status",
    "Wait until the combined commit status on the merge commit leaves pending.", ["passed", "failed", "closed"]),
] as const;

export type SnoozeType = typeof SNOOZE_TYPES[number];
