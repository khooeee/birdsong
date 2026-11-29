import type { ScrollAnchor } from "./captureScrollAnchor";

/**
 * Scroll so the anchored message is back at the top of the viewport. Returns the anchor as
 * measured at the current width, or null when the message is not rendered.
 */
export function restoreScrollAnchor(element: HTMLElement, anchor: ScrollAnchor): ScrollAnchor | null {
  const item = element.querySelector<HTMLElement>(`[data-event-id="${CSS.escape(anchor.id)}"]`);
  if (!item) return null;
  const rect = item.getBoundingClientRect();
  const width = element.clientWidth;
  // At the same width the message wraps the same, so keep the exact offset into it (it may have
  // grown at the bottom since). A new width re-wraps it: keep the same fraction of it instead.
  const at = width === anchor.width ? anchor : { ...anchor, offset: anchor.ratio * rect.height, width };
  element.scrollTop += rect.top + at.offset - element.getBoundingClientRect().top;
  return at;
}
