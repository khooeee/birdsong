const SILENCE_MS = 60_000;

// Leave everyday "I think" and "what if" questions alone.
const OPENERS = [
  /^(?:let me|can i|i want to|i need to|id like to|im going to) (?:just )?(?:think (?:out loud|aloud)|brainstorm)\b/,
  /^(?:im )?(?:just )?thinking (?:out loud|aloud)\b/,
  /^let me (?:just )?(?:(?:think|talk) (?:(?:this|it) through|through this)|keep thinking)\b/,
  /^(?:(?:can|could|would) you )?(?:hear me out(?! of)|just listen)\b/,
  /^(?:let me finish(?: my (?:thought|point))?|im (?:still thinking|not done)(?: yet)?)$/,
  /^(?:dont|do not) (?:answer|respond|reply|say anything|jump in|interrupt)(?: me)?(?: yet| until\b.*)?$/,
  /^(?:give me|i need) (?:a |one )?(?:second|minute|moment) to think\b/,
  /^let me (?:just )?think(?: (?:about (?:this|it|that)|for a (?:second|minute|bit)))?$/,
];

// Listen for invitations in the final clause. "I'll say go ahead" isn't one.
const HANDOFFS = [
  /^(?:your turn|over to you|go ahead|you can (?:answer|respond|talk)(?: now)?|thats (?:it|all))$/,
  /^im (?:done|ready for (?:your )?feedback)$/,
  /^(?:any )?(?:thoughts|feedback|ideas|suggestions)(?: on (?:this|that|it))?$/,
  /^do you have (?:any )?(?:thoughts|feedback|ideas|suggestions)\b/,
  /^(?:give me (?:your |some )?(?:thoughts|take|feedback|opinion)|tell me what you think|weigh in)\b/,
  /^(?:whats your (?:take|opinion)|what are your thoughts|how does that sound|how about you|does that make sense)\b/,
  /^(?:(?:what|how|which(?: one)?) (?:would|do|did) you|do you (?:think|agree)|what should (?:we|i) do)\b/,
  /^(?:what )?am i missing\b/,
  /^would .+ (?:help|work|make sense|be better)$/,
];

// Explicit requests still get the usual tool handling. A rhetorical "what if we..." stays in the brainstorm.
const REQUESTS = [
  /^(?:(?:can|could|would|will) you|lets (?:build|do|implement|go with)|go ahead and|send (?:that|it|this) to|ask the agent)\b/,
  /^(?:(?:stop|pause) listening|mute (?:me|my (?:mic|microphone))|(?:stop|end) (?:voice|(?:the|this) (?:voice )?call)|go to sleep|goodbye)\b/,
  /^(?:stop (?:the )?(?:agent|session)|whats (?:the )?status|whats (?:it|the agent) doing)\b/,
];

function words(text: string): string {
  return text.toLowerCase().replace(/['’]/g, "").replace(/[^\p{L}\p{N}]+/gu, " ").trim()
    .replace(/^(?:(?:hey|birdsong|okay|ok|alright|all right|so|well|um|uh|actually|now|please)(?: |$))+/, "")
    .replace(/ (?:please|birdsong)$/, "")
    .replace(/^i am /, "im ").replace(/^what is /, "whats ");
}

function opens(text: string): boolean {
  return OPENERS.some((cue) => cue.test(text));
}

function wantsFeedback(last: string): boolean {
  // The recognizer sometimes joins the whole thought without punctuation.
  if (/\bwhat do you think$/.test(last) && !/\b(?:say|until|when)\b/.test(last)) return true;
  const question = last.replace(/^(?:can|could|would|will) you (?:please )?/, "");
  return HANDOFFS.some((cue) => cue.test(question));
}

/** Keep the original speech in the call. Only the decision to request a reply is deferred. */
export class ThinkingAloud {
  private until = 0;

  get active(): boolean {
    return Date.now() < this.until;
  }

  reset(): void {
    this.until = 0;
  }

  /** Count silence starting when speech stops, even if a single thought lasts over a minute. */
  setSpeaking(speaking: boolean): void {
    if (this.active) this.until = speaking ? Infinity : Date.now() + SILENCE_MS;
  }

  hear(transcript: string): "listen" | "feedback" | "user" {
    const clauses = transcript.split(/[.!?,;:…—]+/).map(words).filter(Boolean);
    if (!this.active && !clauses.some(opens)) return "user";

    const last = clauses.at(-1) ?? "";
    const quoted = /\b(?:until|when) i say$/.test(clauses.at(-2) ?? "");
    if (!quoted && wantsFeedback(last)) {
      this.reset();
      return "feedback";
    }
    if (!quoted && !opens(last) && REQUESTS.some((cue) => cue.test(last))) {
      this.reset();
      return "user";
    }
    // A long silence ends the hold quietly. It must never send a request on the caller's behalf.
    this.until = Date.now() + SILENCE_MS;
    return "listen";
  }
}
