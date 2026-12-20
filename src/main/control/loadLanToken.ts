import { readFile } from "node:fs/promises";
import { lanTokenPath } from "../storage/userDataPaths";
import { createLanToken } from "./createLanToken";

/** The LAN link bearer token; created once and kept across launches so paired devices stay connected. */
export async function loadLanToken(): Promise<string> {
  try {
    const saved = JSON.parse(await readFile(lanTokenPath(), "utf8")) as { token?: unknown };
    if (typeof saved.token === "string" && saved.token) return saved.token;
  } catch {
    /* missing or unreadable: make a new one */
  }
  return createLanToken();
}
