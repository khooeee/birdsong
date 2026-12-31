/** `base` with `weight` (0–1) of `tint` mixed in, as CSS `color-mix(in srgb, …)` does; both are six-digit hex colors. */
export function mixHex(base: string, tint: string, weight: number): string {
  const channels = [1, 3, 5].map((offset) => {
    const from = parseInt(base.slice(offset, offset + 2), 16);
    const to = parseInt(tint.slice(offset, offset + 2), 16);
    return Math.round(from * (1 - weight) + to * weight).toString(16).padStart(2, "0");
  });
  return "#" + channels.join("");
}
