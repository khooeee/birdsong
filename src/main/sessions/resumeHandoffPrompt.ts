/**
 * First prompt for a session taking over another's work. Normally it reads the source and proposes next steps.
 * When a usage limit stopped the source mid-task, the user is handing the unfinished work over, so it continues it.
 */
export function resumeHandoffPrompt(session: { id: string; title: string }, afterUsageLimit = false): string {
  const title = session.title.replace(/\s+/g, " ").trim();
  const intro = `Take over Birdsong session "${title}" (id: ${session.id}).`;
  if (afterUsageLimit) {
    return `${intro} A usage limit stopped its agent mid-task. Read its transcript, then continue where it left off.`;
  }
  return `${intro} Read its transcript, then suggest the next steps. Don't start them until I confirm.`;
}
