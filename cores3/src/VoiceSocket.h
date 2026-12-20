#pragma once

#include <Arduino.h>
#include <WebSocketsClient.h>
#include <functional>
#include "Config.h"

struct VoiceSocketCallbacks {
  std::function<void()> onOpen;
  std::function<void(const String& activity)> onActivity;
  std::function<void()> onPauseMic;
  std::function<void(const String& event, int id)> onPlayEvent;
  std::function<void(const uint8_t* data, size_t len)> onAudio;
  std::function<void(const String& reason)> onEnded;
  std::function<void(const String& message)> onError;
};

/** WebSocket client for Birdsong's `/voice/phone` live voice stream. */
class VoiceSocket {
 public:
  void begin(const BirdsongConfig& config, const String& sessionId, VoiceSocketCallbacks callbacks);
  void stop();
  void loop();

  bool isConnected() const { return connected_; }
  void sendAudio(const uint8_t* data, size_t len);
  void sendStop();
  void sendMicPaused(bool paused);
  void sendSpeakerActive(bool active);
  void sendPlayed(int id, uint32_t frames);

 private:
  void handleEvent(WStype_t type, uint8_t* payload, size_t length);
  void handleJson(const uint8_t* payload, size_t length);

  WebSocketsClient ws_;
  VoiceSocketCallbacks callbacks_;
  bool active_ = false;
  bool connected_ = false;
};
