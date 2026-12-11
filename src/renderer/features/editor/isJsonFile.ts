/** True for a file holding one JSON document, so not JSON Lines or JSON with comments. */
export function isJsonFile(path: string): boolean {
  return /\.json$/i.test(path);
}
