export type WordAlignment = {
  words: string[];
  wordEndTimeSeconds: number[];
};

type Word = { text: string; end: number; playedAt?: number };
type Utterance = {
  words: Word[];
  through: number;
  stopped: boolean;
};

/** Allow time for mic buffering, speech endpoint detection and the final transcript. */
const FINAL_DELAY_MS = 2_000;

const SMALL = [
  "zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine",
  "ten", "eleven", "twelve", "thirteen", "fourteen", "fifteen", "sixteen", "seventeen", "eighteen", "nineteen",
];
const TENS = ["", "", "twenty", "thirty", "forty", "fifty", "sixty", "seventy", "eighty", "ninety"];
const APPROXIMATE = new Set(["around", "about", "roughly", "approximately"]);

function isNumber(word: string): boolean {
  return /^\d+$/.test(word) || SMALL.includes(word) || TENS.includes(word);
}

/** TTS can align "~48" to one word while recognition writes "around forty-eight". */
function appendWords(words: Word[], text: string, end: number): void {
  const tokens = text.toLowerCase().replace(/['’]/g, "").match(/[\p{L}\p{N}]+/gu) ?? [];
  for (const token of tokens) {
    const previous = words.at(-1)?.text ?? "";
    if (APPROXIMATE.has(previous) && isNumber(token)) words.pop();
    if (!/^\d{1,2}$/.test(token)) {
      // The same duration can be transcribed as "ten years" or "ten-year".
      const unit = isNumber(previous) && /^(second|minute|hour|day|week|month|year)s$/.test(token);
      words.push({ text: unit ? token.slice(0, -1) : token, end });
      continue;
    }
    const n = Number(token);
    if (n < 20) {
      words.push({ text: SMALL[n], end });
    } else {
      words.push({ text: TENS[Math.floor(n / 10)], end });
      if (n % 10) words.push({ text: SMALL[n % 10], end });
    }
  }
}

/** One phone connection. Only the iPhone's built-in speaker opts in. */
export class SpeakerEcho {
  private active = false;
  private nextId = 0;
  private readonly replies = new Map<number, Utterance>();

  setActive(active: boolean): void {
    this.active = active;
    if (!active) this.replies.clear();
  }

  /** A final transcript of already played speech can arrive after an interruption. */
  interrupt(): void {
    for (const reply of this.replies.values()) reply.stopped = true;
  }

  /** Each synthesis request has its own timeline starting at zero. Chimes have none. */
  begin(): number | undefined {
    if (!this.active) return;
    const id = ++this.nextId;
    this.replies.set(id, { words: [], through: 0, stopped: false });
    // Bound memory even if the phone never reports playback.
    this.replies.delete(id - 8);
    return id;
  }

  align(id: number, alignment: WordAlignment): void {
    const reply = this.replies.get(id);
    if (!reply || reply.stopped || !Array.isArray(alignment.words)) return;
    alignment.words.forEach((word, index) => {
      const end = alignment.wordEndTimeSeconds?.[index];
      if (typeof word !== "string" || !Number.isFinite(end)) return;
      appendWords(reply.words, word, end);
    });
  }

  /** Only played PCM counts, even if the entire reply is already queued on the phone. */
  played(id: number, frames: number): void {
    const reply = this.replies.get(id);
    const through = frames / 24_000;
    if (!reply || reply.stopped || through <= reply.through) return;
    reply.through = through;
    // Timestamp each word once. A later buffer after a playback gap must not
    // make an old phrase look recent again.
    const now = Date.now();
    for (const word of reply.words) {
      if (word.end <= through) word.playedAt ??= now - (through - word.end) * 1_000;
    }
  }

  matches(transcript: string): boolean {
    if (!this.replies.size) return false;
    const heard: Word[] = [];
    appendWords(heard, transcript, 0);
    if (heard.length < 2 || !/\s/.test(transcript.trim())) return false;
    const now = Date.now();
    for (const { words } of this.replies.values()) {
      // Require the whole transcript in order, ending at a word just played.
      // Sharing vocabulary or quoting an earlier sentence isn't enough.
      for (let i = heard.length - 1; i < words.length; i++) {
        const playedAt = words[i].playedAt;
        if (playedAt === undefined || now - playedAt > FINAL_DELAY_MS) continue;
        const start = i + 1 - heard.length;
        if (heard.every((word, j) => words[start + j].playedAt !== undefined && words[start + j].text === word.text)) return true;
      }
    }
    return false;
  }
}
