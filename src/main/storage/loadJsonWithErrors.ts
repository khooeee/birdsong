import { readFile } from "node:fs/promises";
import { errorMessage } from "../../shared/errorMessage";
import { isMissingFile } from "./isMissingFile";

/** Missing and blank files are empty. Report other read and JSON errors to the caller. */
export async function loadJsonWithErrors<T extends { errors: string[] }>(
  path: string,
  parse: (value: unknown) => T,
  empty: T,
): Promise<T> {
  let raw: string;
  try {
    raw = await readFile(path, "utf8");
  } catch (error) {
    return isMissingFile(error) ? empty : { ...empty, errors: [String(error)] };
  }
  if (!raw.trim()) return empty;
  try {
    return parse(JSON.parse(raw));
  } catch (error) {
    return { ...empty, errors: [`invalid JSON: ${errorMessage(error)}`] };
  }
}
