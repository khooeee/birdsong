/** One session folder, as the history limits see it. */
export type HistorySession = {
  id: string;
  bytes: number;
  /** The last save of its transcript: its last message, or the last time it was opened. */
  usedAt: number;
  /** Has a bookmark or an unsent draft, or could not be read well enough to tell. */
  kept: boolean;
  /** Stored images its transcripts name; empty unless the scan read them. */
  images: string[];
};

export type HistoryScan = {
  sessions: HistorySession[];
  /** Size of each stored image, by file name. */
  images: Map<string, number>;
  indexBytes: number;
};

/** What the history worker scans; it cannot ask Electron for paths. */
export type HistoryScanRequest = {
  sessionsDir: string;
  imagesDir: string;
  indexPath: string;
  /** Also read every transcript for the images it uses, which takes longer. */
  withImages: boolean;
};
