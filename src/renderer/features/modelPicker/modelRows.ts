import type { SessionConfigSelect } from "../../../shared/sessionConfigSelect";

export interface ModelRow {
  value: string;
  name: string;
  description?: string | null;
  /** The heading it sits under, when the agent groups its models. */
  group?: string;
}

/** A picker's choices as one flat list, in the agent's order. */
export function modelRows(config: SessionConfigSelect): ModelRow[] {
  return config.options.flatMap((entry): ModelRow[] =>
    "group" in entry ? entry.options.map((option) => ({ ...option, group: entry.name })) : [entry],
  );
}
