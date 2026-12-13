/** Short acknowledgments before the coding agent starts; only English for now. */
const ACKS = [
  "On it.",
  "Got it.",
  "Sure.",
  "Right away.",
  "On it — give me a sec.",
  "Working on it.",
  "I'll take a look.",
  "Let me check.",
  "On it now.",
  "Give me a moment.",
  "I'll get on that.",
  "Starting on it.",
  "Okay, on it.",
  "Let me see.",
  "I'll look into it.",
  "On it, one sec.",
  "Be right on it.",
  "Taking care of it.",
  "I'll handle it.",
  "Let me get started.",
];

export function ackPhrase(): string {
  return ACKS[Math.floor(Math.random() * ACKS.length)]!;
}
