import { readFile } from "node:fs/promises";
import path from "node:path";
import { imagesDir } from "../storage/userDataPaths";
import { isStoredImageName } from "./isStoredImageName";

/** The bytes of a transcript image saved on this computer. */
export async function readStoredImage(name: string): Promise<Buffer> {
  if (!isStoredImageName(name)) throw new Error("Not a transcript image.");
  return readFile(path.join(imagesDir(), name));
}
