/** A title's first line, for one-line labels and notices; titles can be multiline. */
export function sessionTitleLine(title: string): string {
  return title.split("\n", 1)[0]!.trim() || "Untitled session";
}
