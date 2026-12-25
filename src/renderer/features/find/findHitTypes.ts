/** The kinds of match Find in History can show or hide, with their button labels in button order. */
export const FIND_HIT_TYPES = { messages: "Messages", thoughts: "Thoughts", tools: "Tools" } as const;

export type FindHitType = keyof typeof FIND_HIT_TYPES;
