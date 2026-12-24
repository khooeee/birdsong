#include "VoiceAudio.h"
#include <M5Unified.h>
#include <esp_heap_caps.h>

namespace {
// The last buffer the speaker takes is still sounding for about this long.
constexpr unsigned long kSpeakerTailMs = 100;

int16_t* allocAudioBuffer(size_t samples) {
  const size_t bytes = samples * sizeof(int16_t);
  void* ptr = heap_caps_malloc(bytes, MALLOC_CAP_SPIRAM | MALLOC_CAP_8BIT);
  if (!ptr) ptr = malloc(bytes);
  return static_cast<int16_t*>(ptr);
}
}

void VoiceAudio::begin() {
  for (auto& buffer : micBuf_) buffer = allocAudioBuffer(kMicSamples);
  for (auto& buffer : playBuf_) buffer = allocAudioBuffer(kSpeakerSliceSamples);
  ring_ = allocAudioBuffer(kRingSamples);
  auto spkCfg = M5.Speaker.config();
  spkCfg.sample_rate = kSpeakerSampleRate;
  M5.Speaker.config(spkCfg);
  M5.Speaker.setVolume(220);

  auto micCfg = M5.Mic.config();
  micCfg.sample_rate = kMicSampleRate;
  M5.Mic.config(micCfg);
}

void VoiceAudio::startMic() {
  if (mode_ == Mode::Mic) return;
  stopAll();
  mode_ = Mode::Mic;
  M5.Mic.begin();
}

void VoiceAudio::startSpeaker() {
  if (mode_ != Mode::Speaker) {
    M5.Mic.end();
    micQueued_ = 0;
    mode_ = Mode::Speaker;
    M5.Speaker.begin();
  }
  speechEnded_ = false;
  lastPlayingMs_ = millis();
}

void VoiceAudio::stopSpeaker() {
  if (mode_ != Mode::Speaker) return;
  M5.Speaker.stop(kSpeakerChannel);
  M5.Speaker.end();
  skipSpeech();
  mode_ = Mode::Idle;
}

void VoiceAudio::stopAll() {
  stopSpeaker();
  if (mode_ == Mode::Mic) M5.Mic.end();
  micQueued_ = 0;
  mode_ = Mode::Idle;
}

void VoiceAudio::playSpeech(const int16_t* samples, size_t count) {
  if (!ring_ || mode_ != Mode::Speaker) {
    consumed_ += count;
    return;
  }
  for (size_t i = 0; i < count; ++i) {
    // The Mac sends at most a second ahead, so the ring has room unless something went wrong.
    if (ringCount_ >= kRingSamples) {
      consumed_ += count - i;
      return;
    }
    ring_[ringWrite_] = samples[i];
    ringWrite_ = (ringWrite_ + 1) % kRingSamples;
    ringCount_++;
  }
}

bool VoiceAudio::isSpeakerBusy() const {
  if (mode_ != Mode::Speaker) return false;
  return !speechEnded_ || ringCount_ > 0 || millis() - lastPlayingMs_ < kSpeakerTailMs;
}

void VoiceAudio::pollMic(const MicCallback& onAudio) {
  if (mode_ != Mode::Mic || !micBuf_[kMicBuffers - 1]) return;
  // Two buffers stay queued while the third is sent, so the recording has no gaps.
  while (micQueued_ > M5.Mic.isRecording()) {
    const int16_t* ready = micBuf_[micOldest_];
    micOldest_ = (micOldest_ + 1) % kMicBuffers;
    micQueued_--;
    const bool queued = queueMic();
    if (onAudio) onAudio(ready, kMicSamples);
    if (!queued) break;
  }
  while (micQueued_ < kMicBuffers - 1 && queueMic()) {}
}

bool VoiceAudio::queueMic() {
  int16_t* buffer = micBuf_[(micOldest_ + micQueued_) % kMicBuffers];
  if (!M5.Mic.record(buffer, kMicSamples, kMicSampleRate, false)) return false;
  micQueued_++;
  return true;
}

void VoiceAudio::pollSpeaker() {
  if (mode_ != Mode::Speaker || !ring_ || !playBuf_[0] || !playBuf_[1]) return;

  while (M5.Speaker.isPlaying(kSpeakerChannel) < 2) {
    const size_t available = ringCount_;
    if (available == 0) break;
    // Wait for a full slice, unless this is the end of the speech.
    if (available < kSpeakerSliceSamples && !speechEnded_) break;
    const size_t take = available < kSpeakerSliceSamples ? available : kSpeakerSliceSamples;
    int16_t* slice = playBuf_[playSlot_];
    for (size_t i = 0; i < take; ++i) slice[i] = ring_[(ringRead_ + i) % kRingSamples];
    if (!M5.Speaker.playRaw(slice, take, kSpeakerSampleRate, false, 1, kSpeakerChannel, false)) break;
    ringRead_ = (ringRead_ + take) % kRingSamples;
    ringCount_ -= take;
    consumed_ += take;
    playSlot_ ^= 1;
  }
  if (M5.Speaker.isPlaying(kSpeakerChannel) > 0) lastPlayingMs_ = millis();
}

void VoiceAudio::skipSpeech() {
  consumed_ += ringCount_;
  ringRead_ = 0;
  ringWrite_ = 0;
  ringCount_ = 0;
  speechEnded_ = true;
}
