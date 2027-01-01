import { isRecord } from "../../shared/isRecord";

/** ACP `auth_required` (-32000): the agent's CLI is not signed in (Mistral Vibe says "Missing API key"). */
export function isAuthRequired(error: unknown): boolean {
  if (!isRecord(error)) return false;
  const { code, message } = error;
  return code === -32000 && typeof message === "string" && /auth|api key/i.test(message);
}
