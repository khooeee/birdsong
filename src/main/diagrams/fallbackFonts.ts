import { readFile } from "node:fs/promises";

// Fonts with many scripts, where macOS and common Linux distributions keep them.
const PATHS = [
  "/System/Library/Fonts/Supplemental/Arial Unicode.ttf",
  "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf",
  "/usr/share/fonts/TTF/DejaVuSans.ttf",
  "/usr/share/fonts/opentype/noto/NotoSansCJK-Regular.ttc",
  "/usr/share/fonts/noto-cjk/NotoSansCJK-Regular.ttc",
  "/usr/share/fonts/google-noto-sans-cjk-fonts/NotoSansCJK-Regular.ttc",
];

/** This computer's fonts for text Sora lacks, such as Japanese or arrows. They are large, so only read when needed. */
export async function fallbackFonts(): Promise<Uint8Array[]> {
  const fonts = await Promise.all(PATHS.map((path) => readFile(path).catch(() => null)));
  return fonts.filter((font) => font !== null);
}
