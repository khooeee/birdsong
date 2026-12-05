const words = new Intl.Segmenter(undefined, { granularity: "word" });

/** Where macOS Option+Left lands from `offset`: the start of the previous word, or 0 if there is none. */
export function previousWordStart(text: string, offset: number): number {
  let start = 0;
  for (const { index, isWordLike } of words.segment(text.slice(0, offset))) {
    if (isWordLike) start = index;
  }
  return start;
}
