import { orList } from "../../../shared/orList";
import { FIND_HIT_TYPES, type FindHitType } from "./findHitTypes";
import type { useFindInHistorySearch } from "./useFindInHistorySearch";

type Search = ReturnType<typeof useFindInHistorySearch>;

/** Stands in for the results when every match is of a hidden type, and offers to show them for this search. */
export function HiddenFindMatches({ search }: { search: Search }) {
  if (!search.shownTypes.size) {
    return <div className="find-sessions-empty">Turn on Messages, Thoughts or Tools to see matches.</div>;
  }
  const searched = (Object.keys(FIND_HIT_TYPES) as FindHitType[]).filter((type) => search.shownTypes.has(type));
  return (
    <div className="find-sessions-empty">
      <div>No matches in {orList(searched)}</div>
      <div className="find-sessions-reveal" data-own-enter>
        {search.hiddenTypes.map((type) => (
          <button
            key={type}
            type="button"
            className="find-sessions-toggle-all"
            onMouseDown={(event) => event.preventDefault()}
            onClick={() => search.revealTypes([type])}
          >
            Show {search.typeCounts[type].toLocaleString()} in {FIND_HIT_TYPES[type]}
          </button>
        ))}
      </div>
    </div>
  );
}
