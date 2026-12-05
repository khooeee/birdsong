import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import type { AgentKind } from "../../shared/agentKind";
import { isRecord } from "../../shared/isRecord";
import { ACP_ADAPTER_PACKAGES } from "../acp/acpAdapterPackages";
import { packageBin } from "../acp/packageBin";

const PACKAGES: Partial<Record<AgentKind, string>> = ACP_ADAPTER_PACKAGES;

/** Version of the ACP adapter Birdsong bundles for `kind`; it updates with Birdsong, not here. */
export function adapterVersion(kind: AgentKind): string | undefined {
  const name = PACKAGES[kind];
  if (!name) return undefined;
  try {
    // packageBin resolves `<package>/dist/index.js`.
    const manifest: unknown = JSON.parse(readFileSync(join(dirname(dirname(packageBin(name))), "package.json"), "utf8"));
    return isRecord(manifest) && typeof manifest.version === "string" ? manifest.version : undefined;
  } catch {
    return undefined;
  }
}
