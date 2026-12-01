import { listenerSet } from "../../../shared/listenerSet";

export interface FindOptions {
  matchCase: boolean;
  wholeWord: boolean;
}

let options: FindOptions = { matchCase: false, wholeWord: false };
const listeners = listenerSet();

/** Find-bar toggles; kept for the app's lifetime so they survive closing the bar. */
export const findOptions = {
  subscribe: listeners.subscribe,

  getSnapshot(): FindOptions {
    return options;
  },

  toggle(key: keyof FindOptions): void {
    options = { ...options, [key]: !options[key] };
    listeners.notify();
  },
};
