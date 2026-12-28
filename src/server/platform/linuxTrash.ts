import { cp, mkdir, rename, rm, writeFile } from "node:fs/promises";
import { homedir } from "node:os";
import { basename, join, resolve } from "node:path";
import { localIsoTime } from "../../main/storage/localIsoTime";

/**
 * Move a file or folder to the user's Trash, as the freedesktop.org spec describes it, so file managers can list and
 * restore it. Written out here because a server often lacks `gio`.
 */
export async function linuxTrash(target: string): Promise<void> {
  const path = resolve(target);
  const trash = join(process.env.XDG_DATA_HOME || join(homedir(), ".local", "share"), "Trash");
  await mkdir(join(trash, "files"), { recursive: true, mode: 0o700 });
  await mkdir(join(trash, "info"), { recursive: true, mode: 0o700 });
  const { name, info } = await claimName(trash, path);
  const destination = join(trash, "files", name);
  try {
    await move(path, destination);
  } catch (error) {
    await rm(info, { force: true });
    throw error;
  }
}

/** The info file comes first: creating it exclusively is what reserves the name. */
async function claimName(trash: string, path: string): Promise<{ name: string; info: string }> {
  const encoded = path.split("/").map(encodeURIComponent).join("/");
  const body = `[Trash Info]\nPath=${encoded}\nDeletionDate=${localIsoTime(new Date()).slice(0, 19)}\n`;
  for (let copy = 1; ; copy++) {
    const name = copy === 1 ? basename(path) : `${basename(path)}.${copy}`;
    const info = join(trash, "info", `${name}.trashinfo`);
    try {
      await writeFile(info, body, { flag: "wx", mode: 0o600 });
      return { name, info };
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== "EEXIST") throw error;
    }
  }
}

async function move(from: string, to: string): Promise<void> {
  try {
    await rename(from, to);
  } catch (error) {
    // Another disk: copy it over instead.
    if ((error as NodeJS.ErrnoException).code !== "EXDEV") throw error;
    await cp(from, to, { recursive: true, preserveTimestamps: true, verbatimSymlinks: true });
    await rm(from, { recursive: true });
  }
}
