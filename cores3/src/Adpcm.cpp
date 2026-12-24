#include "Adpcm.h"

namespace {

constexpr int16_t kSteps[] = {
    7,     8,     9,     10,    11,    12,    13,    14,    16,    17,    19,    21,    23,    25,    28,
    31,    34,    37,    41,    45,    50,    55,    60,    66,    73,    80,    88,    97,    107,   118,
    130,   143,   157,   173,   190,   209,   230,   253,   279,   307,   337,   371,   408,   449,   494,
    544,   598,   658,   724,   796,   876,   963,   1060,  1166,  1282,  1411,  1552,  1707,  1878,  2066,
    2272,  2499,  2749,  3024,  3327,  3660,  4026,  4428,  4871,  5358,  5894,  6484,  7132,  7845,  8630,
    9493,  10442, 11487, 12635, 13899, 15289, 16818, 18500, 20350, 22385, 24623, 27086, 29794, 32767};
constexpr int32_t kLastStep = sizeof(kSteps) / sizeof(kSteps[0]) - 1;
constexpr int8_t kIndexChanges[] = {-1, -1, -1, -1, 2, 4, 6, 8};

int32_t clamp(int32_t value, int32_t low, int32_t high) {
  return value < low ? low : value > high ? high : value;
}

/** Moves the state by one 4-bit code; both sides run this, so they stay in step. */
void advance(adpcm::State& state, uint8_t code) {
  const int32_t step = kSteps[state.index];
  int32_t change = step >> 3;
  if (code & 4) change += step;
  if (code & 2) change += step >> 1;
  if (code & 1) change += step >> 2;
  state.predictor = clamp(state.predictor + (code & 8 ? -change : change), -32768, 32767);
  state.index = clamp(state.index + kIndexChanges[code & 7], 0, kLastStep);
}

uint8_t encodeSample(adpcm::State& state, int16_t sample) {
  int32_t difference = sample - state.predictor;
  uint8_t code = 0;
  if (difference < 0) {
    code = 8;
    difference = -difference;
  }
  int32_t step = kSteps[state.index];
  for (uint8_t bit = 4; bit; bit >>= 1) {
    if (difference >= step) {
      code |= bit;
      difference -= step;
    }
    step >>= 1;
  }
  advance(state, code);
  return code;
}

}  // namespace

size_t adpcm::encode(State& state, const int16_t* samples, size_t count, uint8_t* block) {
  const uint16_t predictor = static_cast<uint16_t>(state.predictor);
  block[0] = predictor & 0xFF;
  block[1] = predictor >> 8;
  block[2] = static_cast<uint8_t>(state.index);
  for (size_t i = 0; i + 1 < count; i += 2) {
    const uint8_t low = encodeSample(state, samples[i]);
    block[kHeaderBytes + i / 2] = low | (encodeSample(state, samples[i + 1]) << 4);
  }
  return kHeaderBytes + count / 2;
}

size_t adpcm::decode(const uint8_t* block, size_t bytes, int16_t* samples) {
  if (bytes <= kHeaderBytes) return 0;
  State state;
  state.predictor = static_cast<int16_t>(block[0] | (block[1] << 8));
  state.index = clamp(block[2], 0, kLastStep);
  const size_t count = (bytes - kHeaderBytes) * 2;
  for (size_t i = 0; i < count; ++i) {
    const uint8_t byte = block[kHeaderBytes + i / 2];
    advance(state, i & 1 ? byte >> 4 : byte & 15);
    samples[i] = static_cast<int16_t>(state.predictor);
  }
  return count;
}
