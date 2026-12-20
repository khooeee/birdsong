#pragma once

#include <Arduino.h>
#include <functional>

/**
 * Half-duplex audio wrapper for M5Stack CoreS3 (Mic and Speaker share I2S0 in M5Unified).
 * Captures 16 kHz mono PCM16 for STT and plays 24 kHz mono PCM16 from TTS via a PSRAM ring buffer.
 */
class VoiceAudio {
 public:
  using MicCallback = std::function<void(const uint8_t* data, size_t len)>;
  using PlayedCallback = std::function<void(uint32_t totalFrames)>;

  void begin();
  void startMic();
  void startSpeaker();
  void stopSpeaker();
  void stopAll();

  void enqueueSpeakerPcm(const uint8_t* data, size_t len);
  void finishSpeakerStream();
  bool isSpeakerBusy() const;
  bool isMicActive() const { return mode_ == Mode::Mic; }
  bool isSpeakerActive() const { return mode_ == Mode::Speaker; }

  void pollMic(const MicCallback& onAudio);
  void pollSpeaker(const PlayedCallback& onPlayed);

 private:
  enum class Mode { Idle, Mic, Speaker };

  static constexpr uint32_t kMicSampleRate = 16000;
  static constexpr size_t kMicSamples = 1600;       // 100 ms chunks
  static constexpr uint32_t kSpeakerSampleRate = 24000;
  static constexpr size_t kSpeakerSliceSamples = 2400; // 100 ms slices
  static constexpr size_t kRingSamples = kSpeakerSampleRate * 5; // 5s buffer
  static constexpr int kSpeakerChannel = 0;

  void resetRing();

  Mode mode_ = Mode::Idle;
  int16_t* micBuf_[2] = {nullptr, nullptr};
  int micSlot_ = 0;
  bool micRecording_ = false;

  int16_t* ring_ = nullptr;
  size_t ringRead_ = 0;
  size_t ringWrite_ = 0;
  size_t ringCount_ = 0;

  int16_t* playBuf_[2] = {nullptr, nullptr};
  int playSlot_ = 0;
  bool streamEnded_ = false;
  uint32_t queuedFrames_ = 0;
  uint32_t lastReportedFrames_ = 0;
};
