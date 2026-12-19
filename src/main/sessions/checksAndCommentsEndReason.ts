import { CHECKS_AND_COMMENTS_ROUNDS } from "../../shared/checksAndCommentsRounds";
import { checksAndCommentsProblems } from "./checksAndCommentsProblems";

/** Why a checks & comments snooze woke, other than the PR merging or closing. */
export type ChecksAndCommentsEnd = { kind: "checksAndComments"; label: string } & (
  | { result: "resolved" }
  | { result: "unresolved"; open: number; failed: boolean }
  | { result: "stopped" | "failed" }
  | { result: "error"; error: string }
);

/** The icon and reason for the session's "Back from snooze" notice. */
export function checksAndCommentsEndReason(end: ChecksAndCommentsEnd): readonly [string, string] {
  const { label } = end;
  switch (end.result) {
    case "resolved":
      return ["✅", `checks & comments resolved on ${label}`];
    case "unresolved":
      return ["❌", `${checksAndCommentsProblems(end.open, end.failed)} on ${label} after ${CHECKS_AND_COMMENTS_ROUNDS} rounds`];
    case "stopped":
      return ["⏰", `fixing ${label} was stopped`];
    case "failed":
      return ["❌", `fixing ${label} failed`];
    case "error":
      return ["❌", `couldn't ask the agent to fix ${label}: ${end.error}`];
  }
}
