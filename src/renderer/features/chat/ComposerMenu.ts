/** A suggestion list over the composer (slash commands, `@` mentions), driven by the prompt's keys. */
export interface ComposerMenu {
  open: boolean;
  next: () => void;
  previous: () => void;
  /** Take the highlighted item. */
  pick: () => void;
  /** Hide the list until the text that opened it changes. */
  dismiss: () => void;
}
