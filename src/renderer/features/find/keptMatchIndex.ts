import { nearestMatchIndex } from "./nearestMatchIndex";

/**
 * Where the current match is after the page changed, so older messages filling in above it do not move the highlight.
 * With no current match yet, the nearest one; null when the current match itself is gone.
 */
export function keptMatchIndex(ranges: Range[], active: Range | null): number | null {
  if (!active) return nearestMatchIndex(ranges, null);
  const index = ranges.findIndex((range) => range.compareBoundaryPoints(Range.START_TO_START, active) === 0);
  return index < 0 ? null : index;
}
