/** For each scroller `trackScrollPosition` is tracking: saves where it is now, holding a message in place. */
export const scrollPlaceSavers = new WeakMap<HTMLElement, (message: HTMLElement) => void>();
