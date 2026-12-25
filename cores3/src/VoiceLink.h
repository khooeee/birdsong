#pragma once

#include <Arduino.h>
#include <deque>
#include <functional>
#include <string>
#include <vector>
#include "Adpcm.h"
#include "BluetoothLink.h"
#include "ShownSession.h"

struct VoiceLinkCallbacks {
  /** Show this session: `sendStep()` moved there, or it changed. */
  std::function<void(const ShownSession& session)> onSession;
  /** The call started. */
  std::function<void()> onOpen;
  std::function<void(const String& activity)> onActivity;
  std::function<void()> onPauseMic;
  /** Speech is about to "start", will "end" after the audio so far, or must "stop" now. */
  std::function<void(const String& event)> onPlayEvent;
  /** 24 kHz mono speech. */
  std::function<void(const int16_t* samples, size_t count)> onAudio;
  std::function<void()> onEnded;
  std::function<void(const String& message)> onError;
  /** The Mac went out of range or Birdsong quit. */
  std::function<void()> onLost;
};

/** Birdsong's voice messages over Bluetooth. `src/main/cores3/Cores3Link.ts` is the other end. */
class VoiceLink {
 public:
  void begin(VoiceLinkCallbacks callbacks);
  void loop();

  /** Birdsong is connected and can start a call. */
  bool isReady() const { return ready_; }
  bool isPaired() const { return bluetooth_.isPaired(); }
  int32_t pairingCode() const { return bluetooth_.pairingCode(); }

  /** Calls the session on screen. */
  void sendCall() { sendJson("{\"type\":\"call\"}"); }
  /**
   * Shows the previous (-1) or next (1) session. A call (`inCall`) goes along: it opens again there, or ends if the Mac
   * had just ended it. Messages about the old call are skipped until the Mac answers.
   */
  void sendStep(int by, bool inCall);
  void sendHangUp() { sendJson("{\"type\":\"stop\"}"); }
  void sendInterrupt() { sendJson("{\"type\":\"interrupt\"}"); }
  void sendMicPaused(bool paused);
  /** Total samples played or skipped since the Mac connected; it sends more speech as this grows. */
  void sendConsumed(uint32_t samples);
  /** 16 kHz mono mic audio. */
  void sendAudio(const int16_t* samples, size_t count);

 private:
  void reset(uint32_t connection);
  void sendJson(const char* json);
  void flush();
  void handlePacket(const uint8_t* packet, size_t size);
  void handleJson();

  BluetoothLink bluetooth_;
  VoiceLinkCallbacks callbacks_;
  uint32_t connection_ = 0;
  unsigned long connectedAtMs_ = 0;
  bool ready_ = false;
  bool stepping_ = false;
  std::string json_;
  std::deque<std::vector<uint8_t>> outbox_;
  adpcm::State micState_;
  uint8_t packet_[BluetoothLink::kMaxPacket];
  int16_t samples_[BluetoothLink::kMaxPacket * 2];
};
