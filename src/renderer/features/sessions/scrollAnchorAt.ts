import type { ScrollAnchor } from "./captureScrollAnchor";

/** An anchor that keeps `message` where it is now in `element`'s viewport. */
export function scrollAnchorAt(element: HTMLElement, message: HTMLElement): ScrollAnchor | undefined {
  const id = message.dataset.eventId;
  if (!id) return undefined;
  const rect = message.getBoundingClientRect();
  const offset = element.getBoundingClientRect().top - rect.top;
  return { id, offset, ratio: rect.height > 0 ? offset / rect.height : 0, width: element.clientWidth };
}
