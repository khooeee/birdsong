import { initWasm, Resvg } from "@resvg/resvg-wasm";
import resvgWasm from "@resvg/resvg-wasm/index_bg.wasm?inline";
import { fallbackFonts } from "./fallbackFonts";
import emoji from "./fonts/NotoEmoji-Regular.ttf?inline";
import soraBold from "./fonts/Sora-Bold.ttf?inline";
import soraRegular from "./fonts/Sora-Regular.ttf?inline";

/** A phone decodes the image to 4 bytes a pixel, and can't show one wider or taller than its graphics chip allows. */
const MAX_PIXELS = 12_000_000;
const MAX_SIDE = 8_000;

const bytes = (dataUrl: string) => Buffer.from(dataUrl.slice(dataUrl.indexOf(",") + 1), "base64");
const ownFonts = [soraRegular, soraBold, emoji].map(bytes);
let ready: Promise<void> | undefined;

/** Paints an SVG `scale` times its own size, or as large as a phone can show, on `background`. */
export async function svgToPng(svg: string, scale: number, background: string) {
  await (ready ??= initWasm(bytes(resvgWasm)));
  // Sora covers European Latin; the emoji font covers only emoji.
  const fontBuffers = /[^\u0000-\u024F]/.test(svg) ? [...ownFonts, ...(await fallbackFonts())] : ownFonts;
  const font = { fontBuffers, defaultFontFamily: "Sora" };
  const natural = new Resvg(svg, { font });
  const { width, height } = natural;
  natural.free();
  const zoom = Math.min(scale, MAX_SIDE / Math.max(width, height), Math.sqrt(MAX_PIXELS / (width * height)));
  const drawing = new Resvg(svg, { font, background, fitTo: { mode: "zoom", value: zoom } });
  try {
    const image = drawing.render();
    const png = Buffer.from(image.asPng());
    image.free();
    return { png, width, height };
  } finally {
    drawing.free();
  }
}
