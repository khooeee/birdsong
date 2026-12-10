import { useState } from "react";
import { hasTag } from "../../../shared/hasTag";
import type { Session } from "../../../shared/session";
import type { SessionFilter } from "../../../shared/tabNav/SessionFilter";

/** The rail's filter. A selected tag drops out once no session in the rail has it. */
export function useSessionFilter(pinned: Session[], unpinned: Session[]) {
  const [filter, setFilter] = useState<SessionFilter>({ query: "", unreadOnly: false, tags: [] });
  const tags = filter.tags.filter((tag) => [...pinned, ...unpinned].some((session) => hasTag(session.tags, tag)));
  if (tags.length !== filter.tags.length) setFilter({ ...filter, tags });
  return [filter, setFilter] as const;
}
