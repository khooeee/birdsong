/** Whether `element` is scrolled more than one viewport above its bottom edge. */
export function isFarFromBottom(element: HTMLElement): boolean {
  return element.scrollHeight - element.clientHeight - element.scrollTop > element.clientHeight;
}
