import { randomUUID } from "node:crypto";
import { isRecord } from "../../../shared/isRecord";
import { RESET_CREDIT_OUTCOMES, type ResetCreditOutcome } from "../../../shared/resetCreditOutcome";
import { requestCodexAppServer } from "./requestCodexAppServer";

/**
 * Spends one earned Codex reset. Each call sends a new idempotency key and is never retried,
 * so one click spends at most one credit.
 */
export async function consumeCodexResetCredit(creditId: string): Promise<ResetCreditOutcome> {
  const result = await requestCodexAppServer("account/rateLimitResetCredit/consume", {
    creditId,
    idempotencyKey: randomUUID(),
  });
  const outcome = isRecord(result) ? result.outcome : undefined;
  if (typeof outcome === "string" && (RESET_CREDIT_OUTCOMES as readonly string[]).includes(outcome)) {
    return outcome as ResetCreditOutcome;
  }
  throw new Error("Codex returned an unknown reset outcome");
}
