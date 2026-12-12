import type { InworldModel } from "../../shared/inworldModel";
import { isRecord } from "../../shared/isRecord";
import { inworldRequest } from "./inworldRequest";

/** The default catalog lists chat models. Keep Inworld's IDs intact, including inworld/models/... */
export async function listInworldModels(key: string): Promise<InworldModel[]> {
  const res = await inworldRequest(key, "/llm/v1alpha/models", { signal: AbortSignal.timeout(15_000) });
  const body: unknown = await res.json();
  const models = new Map<string, InworldModel>();
  if (isRecord(body) && Array.isArray(body.models)) {
    for (const model of body.models) {
      if (!isRecord(model) || typeof model.id !== "string" || !model.id.trim()) continue;
      const capabilities = isRecord(model.spec) && model.spec.capabilities;
      const functionCalling = isRecord(capabilities) && capabilities.functionCalling === true;
      models.set(model.id, { id: model.id, functionCalling });
    }
  }
  if (!models.size) throw new Error("Inworld returned no language models.");
  return [...models.values()];
}
