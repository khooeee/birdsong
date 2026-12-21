import type { AgentSignIn } from "../../../shared/agentSignIn";
import { isRecord } from "../../../shared/isRecord";
import type { CliRun } from "../../shellEnv/CliRun";
import { parseSignInText } from "./parseSignInText";

/** `claude auth status` prints JSON with `loggedIn`, the account's email or auth method, and `loginExpiresAt` for a claude.ai login. */
export function parseClaudeAuthStatus(run: CliRun): AgentSignIn {
  let status: unknown;
  try {
    status = JSON.parse(run.stdout);
  } catch {
    return parseSignInText(run);
  }
  if (!isRecord(status) || typeof status.loggedIn !== "boolean") return parseSignInText(run);
  if (!status.loggedIn) return { state: "signedOut" };
  const account = [status.email, status.authMethod].find((value) => typeof value === "string");
  const endsAt = typeof status.loginExpiresAt === "string" ? Date.parse(status.loginExpiresAt) : NaN;
  return { state: "signedIn", detail: account as string | undefined, ...(Number.isFinite(endsAt) ? { endsAt } : {}) };
}
