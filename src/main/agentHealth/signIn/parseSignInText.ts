import type { AgentSignIn } from "../../../shared/agentSignIn";
import type { CliRun } from "../../shellEnv/CliRun";
import { cliText } from "./cliText";

const SIGNED_OUT = /\bnot (logged|signed) in\b|\blogged out\b|\bunauthenticated\b/i;
const SIGNED_IN = /\b(logged|signed) in\b|\bauthenticated\b/i;

/** Reads a "Logged in as …" or "Not logged in" status line (Codex, Cursor, Devin). */
export function parseSignInText(run: CliRun): AgentSignIn {
  const lines = cliText(run);
  const out = lines.find((line) => SIGNED_OUT.test(line));
  if (out) return { state: "signedOut", detail: out };
  const signedIn = lines.find((line) => SIGNED_IN.test(line));
  if (signedIn) return { state: "signedIn", detail: signedIn };
  return { state: "unknown", detail: lines[0] };
}
