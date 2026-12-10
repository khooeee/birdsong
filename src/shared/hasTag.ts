/** Whether a tag list holds a tag, ignoring case. */
export function hasTag(tags: readonly string[] | undefined, tag: string): boolean {
  const wanted = tag.toLowerCase();
  return !!tags?.some((item) => item.toLowerCase() === wanted);
}
