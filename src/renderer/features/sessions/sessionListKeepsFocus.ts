/** Keep automatic focus changes from interrupting keyboard navigation after selection. */
export function sessionListKeepsFocus(sessionId?: string): boolean {
  const list = document.activeElement?.closest<HTMLElement>("[data-keyboard-selected-session]");
  return !!list && (sessionId === undefined || list.dataset.keyboardSelectedSession === sessionId);
}
