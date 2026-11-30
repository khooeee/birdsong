import { linkSync, lstatSync, mkdirSync, mkdtempSync, readlinkSync, symlinkSync, unlinkSync } from "node:fs";
import { basename, dirname, isAbsolute, join, sep } from "node:path";
import { cronsPath, mcpServersPath, remindersPath, settingsDir, statePath } from "./userDataPaths";

function linkSettingsFile(source: string, target: string, symlinkTarget?: string): void {
  if (symlinkTarget === undefined) {
    linkSync(source, target);
    return;
  }
  // Preserve a relative symlink's referent when moving it into a different directory.
  const originalTarget = isAbsolute(symlinkTarget) ? symlinkTarget : `${dirname(source)}${sep}${symlinkTarget}`;
  symlinkSync(originalTarget, target);
}

/** Move legacy settings before anything reads them, keeping any preexisting settings in place. */
export function migrateSettings(): void {
  const directory = settingsDir();
  const oldDirectory = dirname(directory);
  mkdirSync(directory, { recursive: true, mode: 0o700 });

  let backupDirectory: string | undefined;
  for (const target of [statePath(), mcpServersPath(), cronsPath(), remindersPath()]) {
    const name = basename(target);
    const source = join(oldDirectory, name);
    const legacy = lstatSync(source, { throwIfNoEntry: false });
    if (!legacy) continue;

    const symlinkTarget = legacy.isSymbolicLink() ? readlinkSync(source) : undefined;
    try {
      // Linking keeps the contents and permissions and fails if the destination already exists.
      linkSettingsFile(source, target, symlinkTarget);
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== "EEXIST") throw error;
      const current = lstatSync(target);
      // The two paths can point to the same file if startup was interrupted before unlinking it.
      if (current.dev !== legacy.dev || current.ino !== legacy.ino) {
        backupDirectory ??= mkdtempSync(join(directory, "legacy-"));
        linkSettingsFile(source, join(backupDirectory, name), symlinkTarget);
      }
    }
    unlinkSync(source);
  }
}
