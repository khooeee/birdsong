/** A percentage kept between 0 and 100. */
export function clampPercent(value: number): number {
  return Math.min(100, Math.max(0, value));
}
