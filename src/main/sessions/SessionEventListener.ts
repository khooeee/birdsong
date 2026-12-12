import type { SessionEvents } from "../../shared/birdsongEvents";

/** Keep each channel paired with its payload so checking the channel narrows both. */
export type SessionEvent<K extends keyof SessionEvents = keyof SessionEvents> = {
  [C in K]: [channel: C, payload: SessionEvents[C]];
}[K];

export type SessionEventListener<K extends keyof SessionEvents = keyof SessionEvents> = (...event: SessionEvent<K>) => void;
