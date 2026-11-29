import type { ResetCreditOutcome } from "../../../shared/resetCreditOutcome";

const MESSAGES: Record<Exclude<ResetCreditOutcome, "reset">, string> = {
  nothingToReset: "No limit is eligible for a reset right now.",
  noCredit: "No reset credits are left to use.",
  alreadyRedeemed: "That reset was already used.",
};

/** Message for a reset that spent no credit, or null when the reset went through. */
export function resetOutcomeMessage(outcome: ResetCreditOutcome): string | null {
  return outcome === "reset" ? null : MESSAGES[outcome];
}
