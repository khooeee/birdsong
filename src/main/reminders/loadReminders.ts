import { loadJsonWithErrors } from "../storage/loadJsonWithErrors";
import { remindersPath } from "../storage/userDataPaths";
import { parseRemindersFile } from "./parseRemindersFile";

export async function loadReminders() {
  return loadJsonWithErrors(remindersPath(), parseRemindersFile, { reminders: [], errors: [] });
}
