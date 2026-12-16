import { captureScrollAnchor, type ScrollAnchor } from "./captureScrollAnchor";
import { isScrolledToBottom } from "./isScrolledToBottom";
import { restoreScrollAnchor } from "./restoreScrollAnchor";

/** Saved scroll intent for one transcript: a message to keep at the top, or stuck to the bottom. */
export interface ScrollPosition {
  /** Pixel offset; the fallback while the anchored message is not rendered. */
  top: number;
  pinned: boolean;
  /** Message at the top of the viewport when scrolled up. */
  anchor?: ScrollAnchor;
}

/** `onMove` runs after each scroll or layout change the position accounts for. */
export function trackScrollPosition(element: HTMLElement, position: ScrollPosition, onMove?: () => void): () => void {
  let appliedTop = element.scrollTop;
  // Layout as of the last restore or handled scroll.
  let seenWidth = element.clientWidth;
  let seenHeight = element.scrollHeight;
  const noteLayout = () => {
    seenWidth = element.clientWidth;
    seenHeight = element.scrollHeight;
  };

  const restore = () => {
    // Hidden (Files or Diff mode) there is no layout to restore into, and measuring a
    // zero-size transcript would overwrite the saved position.
    if (element.clientWidth === 0) return;
    if (position.pinned) {
      element.scrollTop = element.scrollHeight;
    } else {
      // Keep the same message at the top rather than the same pixel offset: everything above it
      // may lay out differently than when it was saved (late images and diagrams, a re-fetched
      // transcript, or a new width re-wrapping text).
      const anchor = position.anchor && restoreScrollAnchor(element, position.anchor);
      if (anchor) {
        position.anchor = anchor;
        position.top = element.scrollTop;
      } else {
        element.scrollTop = position.top;
      }
    }
    appliedTop = element.scrollTop;
    noteLayout();
    onMove?.();
  };
  const onScroll = () => {
    // Restoration also emits scroll events; keep the saved intent when content
    // is temporarily shorter (for example, while a transcript is loading).
    if (element.scrollTop === appliedTop) return;
    // When content re-wraps shorter (the right rail closing), the browser clamps scrollTop and
    // fires this event before the ResizeObserver runs. That is not the user scrolling to the
    // bottom: leave the saved intent for `restore`.
    if (element.clientWidth !== seenWidth || element.scrollHeight !== seenHeight) return;
    position.top = element.scrollTop;
    position.pinned = isScrolledToBottom(element);
    position.anchor = position.pinned ? undefined : captureScrollAnchor(element);
    appliedTop = element.scrollTop;
    noteLayout();
    onMove?.();
  };

  const resize = new ResizeObserver(restore);
  const observeSizes = () => {
    resize.disconnect();
    resize.observe(element);
    for (const child of element.children) resize.observe(child);
  };
  const mutations = new MutationObserver(() => {
    observeSizes();
    restore();
  });

  restore();
  observeSizes();
  mutations.observe(element, { childList: true, subtree: true, characterData: true });
  element.addEventListener("scroll", onScroll, { passive: true });
  return () => {
    element.removeEventListener("scroll", onScroll);
    resize.disconnect();
    mutations.disconnect();
  };
}
