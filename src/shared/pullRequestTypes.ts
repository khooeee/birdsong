import { SNOOZE_TYPES, type SnoozeType } from "./snoozeTypes";

type Watch = Extract<SnoozeType, { kind: "pullRequest" }>;

export const PULL_REQUEST_TYPES = Object.fromEntries(
  SNOOZE_TYPES.filter((entry) => entry.kind === "pullRequest").map((entry) => [entry.key, entry]),
) as Record<Watch["key"], Watch>;
