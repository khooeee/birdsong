import type { AgentKind } from "../../shared/agentKind";
import { adapterManifest } from "./adapterManifest";

/** Version of the ACP adapter Birdsong bundles for `kind`; it updates with Birdsong, not here. */
export function adapterVersion(kind: AgentKind): string | undefined {
  const version = adapterManifest(kind)?.version;
  return typeof version === "string" ? version : undefined;
}
