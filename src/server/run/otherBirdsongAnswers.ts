import { readFile } from "node:fs/promises";
import { homedir } from "node:os";
import { join } from "node:path";

/** Whether the Birdsong that wrote `control.json` still runs. Catches desktop apps from before the data folder had a lock. */
export async function otherBirdsongAnswers(): Promise<boolean> {
  try {
    const { spec } = JSON.parse(await readFile(join(homedir(), ".birdsong", "control.json"), "utf8")) as { spec: string };
    const response = await fetch(spec, { signal: AbortSignal.timeout(2_000) });
    return response.ok;
  } catch {
    return false;
  }
}
