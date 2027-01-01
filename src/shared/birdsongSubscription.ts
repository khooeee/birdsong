import type { BirdsongEvents } from "./birdsongEvents";

/** Listens for one event main sends the page; returns an unsubscribe. */
export type BirdsongSubscription<K extends keyof BirdsongEvents> =
  (cb: (payload: BirdsongEvents[K]) => void) => () => void;
