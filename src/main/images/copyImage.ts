import { clipboard, ClipboardItem, nativeImage } from "electron";

/** Copy a transcript image to the clipboard as PNG. */
export async function copyImage(image: Buffer): Promise<void> {
  const png = nativeImage.createFromBuffer(image).toPNG();
  if (!png.byteLength) throw new Error("Could not read the image.");
  const bytes = new Uint8Array(png.byteLength);
  bytes.set(png);
  await clipboard.write([
    new ClipboardItem({ "image/png": new Blob([bytes], { type: "image/png" }) }),
  ]);
}
