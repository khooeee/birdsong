import type { ScrollAnchor } from "./captureScrollAnchor";

/**
 * Scroll so the anchored message is back at its place in the viewport. Returns the anchor with
 * any new offset calculated for the current width, or null when the message is not rendered.
 */
export function restoreScrollAnchor(element: HTMLElement, anchor: ScrollAnchor): ScrollAnchor | null {
  const item = element.querySelector<HTMLElement>(`[data-event-id="${CSS.escape(anchor.id)}"]`);
  if (!item) return null;
  const rect = item.getBoundingClientRect();
  const width = element.clientWidth;
  // Estimate the offset when text rewraps. Keep the original offset for when the viewport
  // returns to its original width, even if the message grew while the rail was open.
  // A message that starts below the viewport's top edge keeps its distance from that edge.
  const at = width === anchor.width || width === anchor.reflow?.width
    ? anchor
    : { ...anchor, reflow: { width, offset: anchor.offset < 0 ? anchor.offset : anchor.ratio * rect.height } };
  const offset = at.reflow?.width === width ? at.reflow.offset : at.offset;
  element.scrollTop += rect.top + offset - element.getBoundingClientRect().top;
  return at;
}
