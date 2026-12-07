/** A modal or image viewer is open, so window-level shortcuts should stand down. */
export function dialogOpen(): boolean {
  return document.querySelector("dialog[open], .image-viewer") !== null;
}
