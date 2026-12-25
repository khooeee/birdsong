import { useMemo, useState } from "react";
import type { FindInSessionsHit } from "../../../shared/findInSessionsHit";
import type { FindHitType } from "./findHitTypes";
import { savedFindTypes } from "./savedFindTypes";
import { typeOfFindHit } from "./typeOfFindHit";

/** Which types of match show: the saved choice, plus any revealed for the current search only. */
export function useFindHitTypes(hits: FindInSessionsHit[]) {
  const [saved, setSaved] = useState(savedFindTypes.read);
  const [revealed, setRevealed] = useState<FindHitType[]>([]);

  const shownTypes = useMemo(() => new Set([...saved, ...revealed]), [saved, revealed]);
  const shownHits = useMemo(() => hits.filter((hit) => shownTypes.has(typeOfFindHit(hit.role))), [hits, shownTypes]);
  const typeCounts = useMemo(() => {
    const counts: Record<FindHitType, number> = { messages: 0, thoughts: 0, tools: 0 };
    for (const hit of hits) counts[typeOfFindHit(hit.role)]++;
    return counts;
  }, [hits]);

  const toggleType = (type: FindHitType) => {
    const others = saved.filter((other) => other !== type);
    const next = shownTypes.has(type) ? others : [...others, type];
    setSaved(next);
    setRevealed(revealed.filter((other) => other !== type));
    savedFindTypes.write(next);
  };

  return { shownTypes, shownHits, typeCounts, toggleType, setRevealed };
}
