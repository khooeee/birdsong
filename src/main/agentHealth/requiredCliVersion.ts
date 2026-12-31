import type { AgentKind } from "../../shared/agentKind";
import { adapterManifest } from "./adapterManifest";
import { compareVersions } from "./compareVersions";

/** Where each bundled adapter's package.json states the oldest CLI it supports. */
const MINIMUM_FIELDS: Partial<Record<AgentKind, string>> = {
  claude: "minimumClaudeCodeVersion",
  codex: "minimumCodexVersion",
};

/** The oldest CLI version the bundled adapter supports, when `installed` is older; undefined when it is fine or unknown. */
export function requiredCliVersion(kind: AgentKind, installed: string | undefined): string | undefined {
  const field = MINIMUM_FIELDS[kind];
  const minimum = field && adapterManifest(kind)?.[field];
  if (!installed || typeof minimum !== "string") return undefined;
  const comparison = compareVersions(installed, minimum);
  return comparison !== undefined && comparison < 0 ? minimum : undefined;
}
