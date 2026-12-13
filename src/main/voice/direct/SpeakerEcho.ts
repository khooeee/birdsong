export type WordAlignment = {
  words: string[];
  wordEndTimeSeconds: number[];
};

type Word = { text: string; end: number };
type Utterance = {
  words: Word[];
  through: number;
  reportedAt: number;
};

/** Allow time for mic buffering, speech endpoint detection and the final transcript. */
const FINAL_DELAY_MS = 2_000;

const SMALL = [
  "zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine",
  "ten", "eleven", "twelve", "thirteen", "fourteen", "fifteen", "sixteen", "seventeen", "eighteen", "nineteen",
];
const TENS = ["", "", "twenty", "thirty", "forty", "fifty", "sixty", "seventy", "eighty", "ninety"];
const APPROXIMATE = new Set(["around", "about", "roughly", "approximately"]);

/** TTS can align "~48" to one word while recognition writes "around forty-eight". */
function appendWords(words: Word[], text: string, end: number): void {
  const tokens = text.toLowerCase().replace(/['’]/g, "").match(/[\p{L}\p{N}]+/gu) ?? [];
  for (const token of tokens) {
    const digit = /^\d{1,2}$/.test(token);
    if (digit || SMALL.includes(token) || TENS.includes(token)) {
      if (APPROXIMATE.has(words.at(-1)?.text ?? "")) words.pop();
    }
    if (!digit) {
      words.push({ text: token, end });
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
    if (!active) this.clear();
  }

  clear(): void {
    this.replies.clear();
  }

  /** Each synthesis request has its own timeline starting at zero. Chimes have none. */
  begin(): number | undefined {
    if (!this.active) return;
    const id = ++this.nextId;
    this.replies.set(id, { words: [], through: 0, reportedAt: 0 });
    // Bound memory even if the phone never reports playback.
    this.replies.delete(id - 8);
    return id;
  }

  align(id: number, alignment: WordAlignment): void {
    const reply = this.replies.get(id);
    if (!reply || !Array.isArray(alignment.words)) return;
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
    if (!reply || through <= reply.through) return;
    reply.through = through;
    reply.reportedAt = Date.now();
  }

  matches(transcript: string): boolean {
    if (!this.replies.size) return false;
    const heard: Word[] = [];
    appendWords(heard, transcript, 0);
    if (heard.length < 2 || !/\s/.test(transcript.trim())) return false;
    const now = Date.now();
    for (const { words, through, reportedAt } of this.replies.values()) {
      const elapsed = now - reportedAt;
      if (!through || elapsed > FINAL_DELAY_MS) continue;
      // Require the whole transcript in order, ending at a word just played.
      // Sharing vocabulary or quoting an earlier sentence isn't enough.
      for (let i = heard.length - 1; i < words.length; i++) {
        const age = through - words[i].end;
        if (age < 0 || age * 1_000 + elapsed > FINAL_DELAY_MS) continue;
        const start = i + 1 - heard.length;
        if (heard.every((word, j) => words[start + j].text === word.text)) return true;
      }
    }
    return false;
  }
}
