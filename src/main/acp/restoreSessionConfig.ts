import type * as acp from "@agentclientprotocol/sdk/unstable";
import type { SessionModelConfig } from "../../shared/session";
import type { AttachOptions } from "./AttachOptions";
import type { SessionConfigOptions } from "./SessionConfigOptions";

/** Applies an opened session's config options: the saved choice, then the preferred one, then the mode used before Plan mode. */
export async function restoreSessionConfig(
  config: SessionConfigOptions,
  options: acp.SessionConfigOption[] | null | undefined,
  saved: SessionModelConfig | null,
  { legacyMode, preferredConfig }: AttachOptions & { preferredConfig?: SessionModelConfig },
): Promise<void> {
  config.note(options);
  await config.restore(saved);
  if (preferredConfig) await config.restore(preferredConfig).catch(() => undefined);
  if (!legacyMode) return;
  try {
    if (await config.restoreLegacyMode(legacyMode.choice)) legacyMode.forget();
  } catch (error) {
    console.warn("[acp] Could not restore the mode used before Plan mode:", error);
  }
}
