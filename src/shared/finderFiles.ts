/** Files opened from Finder, to show as editor tabs in the Home session. */
export type FinderFiles = {
  sessionId: string;
  /** Absolute file paths, in the order Finder sent them. */
  paths: string[];
};
