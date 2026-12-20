#include "VoiceAudio.h"
#include <M5Unified.h>
#include <esp_heap_caps.h>

namespace {
int16_t* allocAudioBuffer(size_t samples) {
  const size_t bytes = samples * sizeof(int16_t);
  void* ptr = heap_caps_malloc(bytes, MALLOC_CAP_SPIRAM | MALLOC_CAP_8BIT);
  if (!ptr) ptr = malloc(bytes);
  return static_cast<int16_t*>(ptr);
}
}

void VoiceAudio::begin() {
  for (int i = 0; i < 2; ++i) {
    micBuf_[i] = allocAudioBuffer(kMicSamples);
    playBuf_[i] = allocAudioBuffer(kSpeakerSliceSamples);
  }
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
  M5.Speaker.stop(kSpeakerChannel);
  M5.Speaker.end();
  resetRing();
  mode_ = Mode::Mic;
  micSlot_ = 0;
  micRecording_ = false;
  M5.Mic.begin();
}

void VoiceAudio::startSpeaker() {
  if (mode_ != Mode::Speaker) {
    M5.Mic.end();
    micRecording_ = false;
    mode_ = Mode::Speaker;
    M5.Speaker.begin();
  }
  resetRing();
}

void VoiceAudio::stopSpeaker() {
  M5.Speaker.stop(kSpeakerChannel);
  M5.Speaker.end();
  resetRing();
  if (mode_ == Mode::Speaker) mode_ = Mode::Idle;
}

void VoiceAudio::stopAll() {
  M5.Mic.end();
  M5.Speaker.stop(kSpeakerChannel);
  M5.Speaker.end();
  micRecording_ = false;
  resetRing();
  mode_ = Mode::Idle;
}

void VoiceAudio::enqueueSpeakerPcm(const uint8_t* data, size_t len) {
  if (!ring_ || mode_ != Mode::Speaker || len < 2) return;
  const size_t samples = len / 2;
  const int16_t* src = reinterpret_cast<const int16_t*>(data);
  for (size_t i = 0; i < samples; ++i) {
    if (ringCount_ >= kRingSamples) {
      // Drop the oldest sample if network delivery outruns the 5s ring buffer.
      ringRead_ = (ringRead_ + 1) % kRingSamples;
      ringCount_--;
    }
    ring_[ringWrite_] = src[i];
    ringWrite_ = (ringWrite_ + 1) % kRingSamples;
    ringCount_++;
  }
}

void VoiceAudio::finishSpeakerStream() {
  streamEnded_ = true;
}

bool VoiceAudio::isSpeakerBusy() const {
  if (mode_ != Mode::Speaker) return false;
  return ringCount_ > 0 || M5.Speaker.isPlaying(kSpeakerChannel) > 0 || !streamEnded_;
}

void VoiceAudio::pollMic(const MicCallback& onAudio) {
  if (mode_ != Mode::Mic || !micBuf_[0] || !micBuf_[1]) return;
  if (!micRecording_) {
    if (M5.Mic.record(micBuf_[micSlot_], kMicSamples, kMicSampleRate, false)) {
      micRecording_ = true;
    }
    return;
  }
  if (M5.Mic.isRecording()) return;

  const int readySlot = micSlot_;
  micSlot_ ^= 1;
  micRecording_ = M5.Mic.record(micBuf_[micSlot_], kMicSamples, kMicSampleRate, false);
  if (onAudio) {
    onAudio(reinterpret_cast<const uint8_t*>(micBuf_[readySlot]), kMicSamples * sizeof(int16_t));
  }
}

void VoiceAudio::pollSpeaker(const PlayedCallback& onPlayed) {
  if (mode_ != Mode::Speaker || !ring_ || !playBuf_[0] || !playBuf_[1]) return;

  while (M5.Speaker.isPlaying(kSpeakerChannel) < 2) {
    const size_t available = ringCount_;
    if (available == 0) break;
    // Wait until a full slice arrives unless the server ended the utterance.
    if (available < kSpeakerSliceSamples && !streamEnded_) break;
    const size_t take = available < kSpeakerSliceSamples ? available : kSpeakerSliceSamples;
    int16_t* dst = playBuf_[playSlot_];
    for (size_t i = 0; i < take; ++i) {
      dst[i] = ring_[ringRead_];
      ringRead_ = (ringRead_ + 1) % kRingSamples;
    }
    ringCount_ -= take;
    if (M5.Speaker.playRaw(dst, take, kSpeakerSampleRate, false, 1, kSpeakerChannel, false)) {
      playSlot_ ^= 1;
      queuedFrames_ += static_cast<uint32_t>(take);
    } else {
      break;
    }
  }

  if (!onPlayed) return;
  const int queued = M5.Speaker.isPlaying(kSpeakerChannel);
  // Report frames once slices have left the two-buffer queue (or all at end of utterance).
  if (queued == 0 && lastReportedFrames_ < queuedFrames_) {
    lastReportedFrames_ = queuedFrames_;
    onPlayed(lastReportedFrames_);
  } else if (queuedFrames_ >= lastReportedFrames_ + kSpeakerSliceSamples * 2) {
    lastReportedFrames_ = queuedFrames_ - kSpeakerSliceSamples;
    onPlayed(lastReportedFrames_);
  }
}

void VoiceAudio::resetRing() {
  ringRead_ = 0;
  ringWrite_ = 0;
  ringCount_ = 0;
  streamEnded_ = false;
  queuedFrames_ = 0;
  lastReportedFrames_ = 0;
}
