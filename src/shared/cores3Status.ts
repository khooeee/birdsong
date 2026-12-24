/** The CoreS3 speakerphone as Settings shows it. */
export interface Cores3Status {
  /** Only the Mac app can connect to one. */
  supported: boolean;
  /** A CoreS3 was paired with this Mac. */
  paired: boolean;
  state: "off" | "pairing" | "searching" | "connected";
  /** Why the last pairing or connection didn't work. */
  error: string | null;
}
