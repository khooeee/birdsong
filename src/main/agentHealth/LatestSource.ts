/** Where to read the latest release for an install. */
export type LatestSource =
  | { npm: string; bin?: string }
  | { pypi: string }
  | { brew: string; cask: boolean; name: string }
  | { github: string }
  /** A release page or installer read as text. The first capture group contains the version. */
  | { page: string; pattern: RegExp };
