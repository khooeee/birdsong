import { isRecord } from "../../shared/isRecord";
import type { WorkflowPosition } from "./WorkflowPosition";

/**
 * A saved run's position. Runs saved before groups nested kept the top-level `step` and the `inner` one in its group,
 * and a run whose Repeat ran out of rounds pointed inside it rather than at the Repeat.
 */
export function readWorkflowPosition(value: unknown, legacyOutOfRounds: boolean): WorkflowPosition {
  if (!isRecord(value)) throw new Error("The run has no position.");
  const round = typeof value.round === "number" ? value.round : undefined;
  if (Array.isArray(value.path) && value.path.every(Number.isInteger)) return { path: value.path as number[], round };
  const { step, inner } = value;
  if (typeof step !== "number") throw new Error("The run has no position.");
  return { path: typeof inner === "number" && !legacyOutOfRounds ? [step, inner] : [step], round };
}
