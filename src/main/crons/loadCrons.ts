import { loadJsonWithErrors } from "../storage/loadJsonWithErrors";
import { cronsPath } from "../storage/userDataPaths";
import { parseCronsFile } from "./parseCronsFile";

export async function loadCrons() {
  return loadJsonWithErrors(cronsPath(), parseCronsFile, { jobs: [], errors: [] });
}
