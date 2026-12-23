import type { AgentSignIn } from "../../../shared/agentSignIn";
import type { CliRun } from "../../shellEnv/CliRun";
import { parseSignInText } from "./parseSignInText";

/** `devin auth status` prints "Logged in (via Devin)."; Devin's docs say those tokens don't expire by default. */
export function parseDevinAuthStatus(run: CliRun): AgentSignIn {
  const signIn = parseSignInText(run);
  const lasts = signIn.state === "signedIn" && /\(via Devin\)/i.test(signIn.detail ?? "");
  return lasts ? { ...signIn, expiry: "never" } : signIn;
}
