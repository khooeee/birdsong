import type { AgentKind } from "../../shared/agentKind";
import { AGENT_LABELS } from "../../shared/agentLabels";
import { formatAgentError } from "../../shared/formatAgentError";
import { isAuthRequired } from "../acp/isAuthRequired";
import { agentCliPath } from "./agentCliPath";
import { readCliVersion } from "./readCliVersion";
import { requiredCliVersion } from "./requiredCliVersion";

/** How a Claude Code that is too old fails, new or reopened; its long advice is for adapter developers. */
const OUTDATED_FAILURE = /is too old|unknown option '--initialize-fields/;

/** Leads a failed start with "too old, update" when the CLI is older than the bundled adapter supports. */
export async function withOutdatedCliHint(agent: AgentKind, error: unknown): Promise<unknown> {
  if (isAuthRequired(error)) return error;
  const path = await agentCliPath(agent).catch(() => undefined);
  const version = path && (await readCliVersion(path));
  const required = version && requiredCliVersion(agent, version);
  if (!required) return error;
  const hint = `${AGENT_LABELS[agent]} ${version} is too old for Birdsong. Update to ${required} or newer in Agent Health.`;
  // The CLI may be old and the failure something else, so any other error stays.
  const reason = formatAgentError(error);
  return new Error(OUTDATED_FAILURE.test(reason) ? hint : `${hint} (${reason})`, { cause: error });
}
