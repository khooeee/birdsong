/** First prompt for a session taking over another's work: read it, then propose next steps. */
export function resumeHandoffPrompt(session: { id: string; title: string }): string {
  const title = session.title.replace(/\s+/g, " ").trim();
  return `Take over Birdsong session "${title}" (id: ${session.id}). Read its transcript, then suggest the next steps. Don't start them until I confirm.`;
}
