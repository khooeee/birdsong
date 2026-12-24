const STEPS = [
  7, 8, 9, 10, 11, 12, 13, 14, 16, 17, 19, 21, 23, 25, 28, 31, 34, 37, 41, 45, 50, 55, 60, 66, 73, 80, 88, 97, 107, 118,
  130, 143, 157, 173, 190, 209, 230, 253, 279, 307, 337, 371, 408, 449, 494, 544, 598, 658, 724, 796, 876, 963, 1060,
  1166, 1282, 1411, 1552, 1707, 1878, 2066, 2272, 2499, 2749, 3024, 3327, 3660, 4026, 4428, 4871, 5358, 5894, 6484, 7132,
  7845, 8630, 9493, 10442, 11487, 12635, 13899, 15289, 16818, 18500, 20350, 22385, 24623, 27086, 29794, 32767,
];
const INDEX_CHANGES = [-1, -1, -1, -1, 2, 4, 6, 8];
const HEADER_BYTES = 3;

type State = { predictor: number; index: number };

const clamp = (value: number, low: number, high: number) => Math.min(high, Math.max(low, value));

/** Moves the state by one 4-bit code; both sides run this, so they stay in step. */
function advance(state: State, code: number): void {
  const step = STEPS[state.index]!;
  let change = step >> 3;
  if (code & 4) change += step;
  if (code & 2) change += step >> 1;
  if (code & 1) change += step >> 2;
  state.predictor = clamp(state.predictor + (code & 8 ? -change : change), -32768, 32767);
  state.index = clamp(state.index + INDEX_CHANGES[code & 7]!, 0, STEPS.length - 1);
}

function encodeSample(state: State, sample: number): number {
  let difference = sample - state.predictor;
  let code = 0;
  if (difference < 0) {
    code = 8;
    difference = -difference;
  }
  let step = STEPS[state.index]!;
  for (const bit of [4, 2, 1]) {
    if (difference >= step) {
      code |= bit;
      difference -= step;
    }
    step >>= 1;
  }
  advance(state, code);
  return code;
}

/**
 * IMA ADPCM, which makes speech a quarter of the size so it fits over Bluetooth. Each block starts with
 * its own state (sample as int16 LE, then step index). `cores3/src/Adpcm.cpp` is the other half; run
 * `scripts/check-cores3-audio.mjs` after changing either.
 */
export const adpcm = {
  headerBytes: HEADER_BYTES,

  /** An encoder keeps its state between blocks. An odd last sample is repeated to fill its byte. */
  encoder(): (samples: Int16Array) => Uint8Array {
    const state: State = { predictor: 0, index: 0 };
    return (samples) => {
      const block = new Uint8Array(HEADER_BYTES + Math.ceil(samples.length / 2));
      new DataView(block.buffer).setInt16(0, state.predictor, true);
      block[2] = state.index;
      for (let i = 0; i < samples.length; i += 2) {
        const low = encodeSample(state, samples[i]!);
        block[HEADER_BYTES + i / 2] = low | (encodeSample(state, samples[i + 1] ?? samples[i]!) << 4);
      }
      return block;
    };
  },

  decode(block: Uint8Array): Int16Array {
    if (block.byteLength <= HEADER_BYTES) return new Int16Array(0);
    const state: State = {
      predictor: new DataView(block.buffer, block.byteOffset).getInt16(0, true),
      index: clamp(block[2]!, 0, STEPS.length - 1),
    };
    const samples = new Int16Array((block.byteLength - HEADER_BYTES) * 2);
    for (let i = 0; i < samples.length; i++) {
      const byte = block[HEADER_BYTES + (i >> 1)]!;
      advance(state, i & 1 ? byte >> 4 : byte & 15);
      samples[i] = state.predictor;
    }
    return samples;
  },
};
