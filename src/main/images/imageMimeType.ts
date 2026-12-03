const MIME_TYPES: Record<string, string> = {
  png: "image/png",
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  gif: "image/gif",
  webp: "image/webp",
};

/** Content type for an image file name Birdsong can store, or undefined. */
export function imageMimeType(name: string): string | undefined {
  const ext = name.split(".").pop()?.toLowerCase();
  return ext ? MIME_TYPES[ext] : undefined;
}
