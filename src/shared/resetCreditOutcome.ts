/** What Codex did with a reset request. Only `reset` spends a credit. */
export const RESET_CREDIT_OUTCOMES = ["reset", "nothingToReset", "noCredit", "alreadyRedeemed"] as const;

export type ResetCreditOutcome = (typeof RESET_CREDIT_OUTCOMES)[number];
