/** When old sessions move to the Trash; 0 turns a limit off. */
export type HistoryLimits = {
  /** Most disk space for sessions, their images and the search index, in GB. */
  historyMaxGb: number;
  /** Longest a session stays after it was last used, in months. */
  historyMaxMonths: number;
};

const DEFAULTS: HistoryLimits = { historyMaxGb: 5, historyMaxMonths: 24 };

function choice(choices: readonly number[], value: unknown, fallback: number): number {
  return choices.find((entry) => entry === value) ?? fallback;
}

/** The limits Settings offers. Anything else in a settings file reads as the default, since a limit removes sessions. */
export const historyLimits = {
  sizesGb: [1, 2, 5, 10, 20, 50, 0],
  months: [6, 12, 24, 0],

  parse(value?: Partial<Record<keyof HistoryLimits, unknown>> | null): HistoryLimits {
    return {
      historyMaxGb: choice(historyLimits.sizesGb, value?.historyMaxGb, DEFAULTS.historyMaxGb),
      historyMaxMonths: choice(historyLimits.months, value?.historyMaxMonths, DEFAULTS.historyMaxMonths),
    };
  },
};
