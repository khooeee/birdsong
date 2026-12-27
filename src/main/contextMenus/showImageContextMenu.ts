import { BrowserWindow, Menu } from "electron";
import { copyImage } from "../images/copyImage";
import { readStoredImage } from "../images/readStoredImage";
import { saveImageFile } from "../images/saveImageFile";

/** Native Copy / Save… menu for a transcript image, which `load` reads from the computer that has it. */
export function showImageContextMenu(
  win: BrowserWindow | null, name: string, load: (name: string) => Promise<Buffer> = readStoredImage,
): void {
  if (!win || win.isDestroyed()) return;
  const read = () => load(name);
  Menu.buildFromTemplate([
    { label: "Copy", click: () => void read().then(copyImage).catch(console.error) },
    { label: "Save…", click: () => void saveImageFile(win, name, read).catch(console.error) },
  ]).popup({ window: win });
}
