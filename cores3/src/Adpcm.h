#pragma once

#include <cstddef>
#include <cstdint>

/**
 * IMA ADPCM: speech at a quarter of the size, so it fits over Bluetooth. Each block starts with its own
 * state (sample as int16 LE, then step index), so blocks decode on their own. `src/main/cores3/adpcm.ts`
 * is the other half; run `scripts/check-cores3-audio.mjs` after changing either.
 */
namespace adpcm {

constexpr size_t kHeaderBytes = 3;

struct State {
  int32_t predictor = 0;
  int32_t index = 0;
};

/** Writes `kHeaderBytes + samples / 2` bytes and returns that size. `samples` must be even. */
size_t encode(State& state, const int16_t* samples, size_t count, uint8_t* block);

/** Writes two samples for each byte after the header and returns how many. */
size_t decode(const uint8_t* block, size_t bytes, int16_t* samples);

}  // namespace adpcm
