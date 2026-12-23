import type { AgentSignIn } from "../../../shared/agentSignIn";
import type { CliRun } from "../../shellEnv/CliRun";
import { parseSignInText } from "./parseSignInText";

/** `codex login status` prints "Logged in using ChatGPT"; Codex renews only that kind of login itself. */
export function parseCodexLoginStatus(run: CliRun): AgentSignIn {
  const signIn = parseSignInText(run);
  const renews = signIn.state === "signedIn" && /\busing ChatGPT\b/i.test(signIn.detail ?? "");
  return renews ? { ...signIn, expiry: "renews" } : signIn;
}
