const VERSION = /\d+\.\d+(?:\.\d+)*(?:-[0-9A-Za-z-]+(?:\.[0-9A-Za-z-]+)*)?/;

/** The first version in the output, with its revision when a CLI repeats the full version in parentheses. */
export function parseVersion(output: string): string | undefined {
  const match = VERSION.exec(output);
  if (!match) return undefined;
  const [release] = match;
  const remainder = output.slice(match.index + release.length);
  const build = /^\s*\(([^\s)]+)\)/.exec(remainder)?.[1];
  return build?.startsWith(`${release}-`) && VERSION.exec(build)?.[0] === build ? build : release;
}
