import type { SessionModelConfig } from "../../shared/session";
import type { SessionConfigOptions } from "./SessionConfigOptions";

/**
 * Keeps the parent's model and effort in its fork. Agents may open a fork with their own defaults:
 * Claude reads the effort from its settings files, because the conversation does not store it.
 * If the agent refuses, the fork still opens and shows the model and effort it really uses.
 */
export async function restoreForkConfig(
  fork: SessionConfigOptions,
  parent: SessionModelConfig | null,
): Promise<void> {
  try {
    await fork.restore(parent);
  } catch (error) {
    console.warn("[acp] Could not keep the model and effort in the fork:", error);
  }
}
