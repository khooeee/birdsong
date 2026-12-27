import type { BrowserWindow } from "electron";
import { writeFile } from "node:fs/promises";
import path from "node:path";
import { windowDialog } from "../dialogs/windowDialog";

/** Save-as dialog for a transcript image; `read` loads it once a place is picked. */
export async function saveImageFile(win: BrowserWindow | null, name: string, read: () => Promise<Buffer>): Promise<void> {
  const extension = path.extname(name).slice(1);
  const options: Electron.SaveDialogOptions = {
    defaultPath: `image.${extension}`,
    filters: [{ name: "Image", extensions: [extension] }],
    properties: ["createDirectory", "showOverwriteConfirmation"],
  };
  const result = await windowDialog.save(win, options);
  if (result.canceled || !result.filePath) return;
  await writeFile(result.filePath, await read());
}
