const words = new Intl.Segmenter(undefined, { granularity: "word" });

/** The end of the last word before `offset`, or 0 if there is none. */
export function previousWordEnd(text: string, offset: number): number {
  let end = 0;
  for (const { index, segment, isWordLike } of words.segment(text.slice(0, offset))) {
    if (isWordLike) end = index + segment.length;
  }
  return end;
}
