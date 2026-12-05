import type { PromptMentions } from "./PromptMentions";

/** The `<birdsong_context>` lines telling the agent which sessions the user mentioned and how to read them. */
export function mentionedSessionsContext(sessions: PromptMentions["sessions"], hasBirdsongTools: boolean): string | null {
  if (sessions.length === 0) return null;
  const how = hasBirdsongTools ? " Read them with the Birdsong read_transcript tool." : "";
  return [
    `The user mentioned these Birdsong sessions.${how}`,
    ...sessions.map((session) => `- "${session.title}" (sessionId: ${session.id}, agent: ${session.agent}, cwd: ${session.cwd})`),
  ].join("\n");
}
