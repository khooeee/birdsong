/** What a finished CLI run printed, and its exit code (null when a signal stopped it). */
export interface CliRun {
  code: number | null;
  stdout: string;
  stderr: string;
}
