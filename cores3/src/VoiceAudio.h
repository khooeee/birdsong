#pragma once

#include <Arduino.h>
#include <functional>

/**
 * Half-duplex audio for the CoreS3, whose mic and speaker share I2S0 in M5Unified.
 * Records 16 kHz mono for speech recognition and plays 24 kHz mono speech through a PSRAM ring buffer.
 */
class VoiceAudio {
 public:
  using MicCallback = std::function<void(const int16_t* samples, size_t count)>;

  void begin();
  void startMic();
  /** Speech is coming. It plays after any that is still playing. */
  void startSpeaker();
  /** Skips what is left to play. */
  void stopSpeaker();
  void stopAll();

  /** Speech that arrives while the speaker is off is skipped. */
  void playSpeech(const int16_t* samples, size_t count);
  /** No more speech until the next `startSpeaker()`. */
  void finishSpeech() { speechEnded_ = true; }
  bool isSpeakerBusy() const;
  /** Total speech samples played or skipped. */
  uint32_t consumedSamples() const { return consumed_; }
  bool isMicActive() const { return mode_ == Mode::Mic; }

  void pollMic(const MicCallback& onAudio);
  void pollSpeaker();

 private:
  enum class Mode { Idle, Mic, Speaker };

  static constexpr uint32_t kMicSampleRate = 16000;
  static constexpr size_t kMicSamples = 1600;       // 100 ms chunks
  static constexpr size_t kMicBuffers = 3;
  static constexpr uint32_t kSpeakerSampleRate = 24000;
  static constexpr size_t kSpeakerSliceSamples = 2400; // 100 ms slices
  static constexpr size_t kRingSamples = kSpeakerSampleRate * 5; // 5s buffer
  static constexpr int kSpeakerChannel = 0;

  bool queueMic();
  void skipSpeech();

  Mode mode_ = Mode::Idle;
  int16_t* micBuf_[kMicBuffers] = {};
  size_t micOldest_ = 0;
  size_t micQueued_ = 0;

  int16_t* ring_ = nullptr;
  size_t ringRead_ = 0;
  size_t ringWrite_ = 0;
  size_t ringCount_ = 0;

  int16_t* playBuf_[2] = {nullptr, nullptr};
  int playSlot_ = 0;
  bool speechEnded_ = false;
  uint32_t consumed_ = 0;
  unsigned long lastPlayingMs_ = 0;
};
