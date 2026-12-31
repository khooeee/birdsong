import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import type { AgentKind } from "../../shared/agentKind";
import { isRecord } from "../../shared/isRecord";
import { ACP_ADAPTER_PACKAGES } from "../acp/acpAdapterPackages";
import { packageBin } from "../acp/packageBin";

const PACKAGES: Partial<Record<AgentKind, string>> = ACP_ADAPTER_PACKAGES;

/** The package.json of the ACP adapter Birdsong bundles for `kind`; undefined for agents that need none. */
export function adapterManifest(kind: AgentKind): Record<string, unknown> | undefined {
  const name = PACKAGES[kind];
  if (!name) return undefined;
  try {
    // packageBin resolves `<package>/dist/index.js`.
    const manifest: unknown = JSON.parse(readFileSync(join(dirname(dirname(packageBin(name))), "package.json"), "utf8"));
    return isRecord(manifest) ? manifest : undefined;
  } catch {
    return undefined;
  }
}
