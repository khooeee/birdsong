/** Why quitting would interrupt work, or null when nothing is running. `resumes`: they carry on at the next launch. */
export function quitWarningDetail(runningChats: number, resumes: boolean): string | null {
  if (runningChats === 0) return null;
  const one = runningChats === 1;
  const running = one ? "1 chat is still running." : `${runningChats} chats are still running.`;
  if (resumes) return `${running} ${one ? "It" : "They"} will resume when Birdsong opens again.`;
  return `${running} Quitting will stop ${one ? "it" : "them"}.`;
}
