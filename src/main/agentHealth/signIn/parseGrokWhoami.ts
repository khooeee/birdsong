import type { AgentSignIn } from "../../../shared/agentSignIn";
import { isRecord } from "../../../shared/isRecord";
import type { CliRun } from "../../shellEnv/CliRun";
import { parseSignInText } from "./parseSignInText";

/** `grok whoami --format json` says whether it is signed in and holds a refresh token, which Grok renews its login with. */
export function parseGrokWhoami(run: CliRun): AgentSignIn {
  let status: unknown;
  try {
    status = JSON.parse(run.stdout);
  } catch {
    return parseSignInText(run);
  }
  if (!isRecord(status) || typeof status.isAuthenticated !== "boolean") return parseSignInText(run);
  if (!status.isAuthenticated) {
    return { state: "signedOut", detail: typeof status.message === "string" ? status.message : undefined };
  }
  const email = isRecord(status.userInfo) ? status.userInfo.email : undefined;
  return {
    state: "signedIn",
    detail: typeof email === "string" ? `Logged in as ${email}` : undefined,
    ...(status.hasRefreshToken === true ? { expiry: "renews" as const } : {}),
  };
}
