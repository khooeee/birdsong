const VERSION = /\d+\.\d+(?:\.\d+)*(?:-[0-9A-Za-z]+(?:\.[0-9A-Za-z]+)*)?/;

/** The first version number in `--version` output, e.g. "2.1.3" from "2.1.3 (Claude Code)". */
export function parseVersion(output: string): string | undefined {
  return VERSION.exec(output)?.[0];
}
