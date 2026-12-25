import { FIND_HIT_TYPES, type FindHitType } from "./findHitTypes";
import type { useFindInHistorySearch } from "./useFindInHistorySearch";

type Search = ReturnType<typeof useFindInHistorySearch>;

/** The Messages, Thoughts and Tools buttons under the search box, with how many matches each has. */
export function FindTypeButtons({ search }: { search: Search }) {
  return (
    <div className="find-sessions-types" role="group" aria-label="Show matches in" data-own-enter>
      {(Object.keys(FIND_HIT_TYPES) as FindHitType[]).map((type) => (
        <button
          key={type}
          type="button"
          className="find-sessions-type"
          aria-pressed={search.shownTypes.has(type)}
          // Keep focus in the search box so arrows and Enter still work on the results.
          onMouseDown={(event) => event.preventDefault()}
          onClick={() => search.toggleType(type)}
        >
          {FIND_HIT_TYPES[type]}
          {search.hasResults && <span>{search.typeCounts[type].toLocaleString()}</span>}
        </button>
      ))}
    </div>
  );
}
