import { orList } from "../../shared/orList";
import type { WorkflowStep } from "../../shared/workflow";
import { stepAt } from "./stepAt";
import type { WorkflowNext } from "./WorkflowNext";

/** Why a run paused at the Repeat at `next.at`, for the user to pick Retry, Skip or Stop. */
export function repeatPauseReason(
  steps: readonly WorkflowStep[], { at, pause }: WorkflowNext, outcome: string | undefined,
): string {
  const repeat = stepAt(steps, at);
  if (repeat.kind !== "repeat") return "The Repeat can't go on.";
  if (pause === "out of rounds") {
    return `Ran ${repeat.max} times without ending as ${orList(repeat.until.map((until) => `"${until}"`))}.`;
  }
  return outcome === undefined
    ? `No step ran in round ${at.round} of the Repeat, since no step has given an outcome for its Ifs to match.`
    : `No step ran in round ${at.round} of the Repeat, since none of its Ifs match "${outcome}".`;
}
