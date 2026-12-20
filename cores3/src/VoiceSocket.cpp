#include "VoiceSocket.h"
#include <ArduinoJson.h>

void VoiceSocket::begin(const BirdsongConfig& config, const String& sessionId, VoiceSocketCallbacks callbacks) {
  stop();
  callbacks_ = std::move(callbacks);
  active_ = true;
  connected_ = false;

  const String path = "/voice/phone?token=" + config.token + "&sessionId=" + sessionId + "&ackGain=0.7";
  ws_.begin(config.host.c_str(), config.port, path.c_str());
  ws_.onEvent([this](WStype_t type, uint8_t* payload, size_t length) { handleEvent(type, payload, length); });
  ws_.setReconnectInterval(0);
  ws_.enableHeartbeat(15000, 5000, 2);
}

void VoiceSocket::stop() {
  if (!active_) return;
  active_ = false;
  connected_ = false;
  ws_.disconnect();
}

void VoiceSocket::loop() {
  if (active_) ws_.loop();
}

void VoiceSocket::sendAudio(const uint8_t* data, size_t len) {
  if (connected_) ws_.sendBIN(data, len);
}

void VoiceSocket::sendStop() {
  if (!connected_) return;
  ws_.sendTXT("{\"type\":\"stop\"}");
}

void VoiceSocket::sendMicPaused(bool paused) {
  if (!connected_) return;
  ws_.sendTXT(paused ? "{\"type\":\"mic\",\"paused\":true}" : "{\"type\":\"mic\",\"paused\":false}");
}

void VoiceSocket::sendSpeakerActive(bool active) {
  if (!connected_) return;
  ws_.sendTXT(active ? "{\"type\":\"speaker\",\"active\":true}" : "{\"type\":\"speaker\",\"active\":false}");
}

void VoiceSocket::sendPlayed(int id, uint32_t frames) {
  if (!connected_ || id < 0) return;
  char buf[64];
  snprintf(buf, sizeof(buf), "{\"type\":\"played\",\"id\":%d,\"frames\":%lu}", id, static_cast<unsigned long>(frames));
  ws_.sendTXT(buf);
}

void VoiceSocket::handleEvent(WStype_t type, uint8_t* payload, size_t length) {
  switch (type) {
    case WStype_CONNECTED:
      connected_ = true;
      break;
    case WStype_BIN:
      if (callbacks_.onAudio) callbacks_.onAudio(payload, length);
      break;
    case WStype_TEXT:
      handleJson(payload, length);
      break;
    case WStype_DISCONNECTED: {
      const bool wasActive = active_;
      connected_ = false;
      active_ = false;
      if (wasActive && callbacks_.onEnded) callbacks_.onEnded("Disconnected");
      break;
    }
    case WStype_ERROR:
      if (active_ && callbacks_.onError) callbacks_.onError("Voice socket error");
      break;
    default:
      break;
  }
}

void VoiceSocket::handleJson(const uint8_t* payload, size_t length) {
  JsonDocument doc;
  if (deserializeJson(doc, payload, length)) return;
  const String msgType = doc["type"] | "";
  if (msgType == "open") {
    if (callbacks_.onOpen) callbacks_.onOpen();
  } else if (msgType == "activity") {
    if (callbacks_.onActivity) callbacks_.onActivity(doc["activity"] | "idle");
  } else if (msgType == "mic") {
    if ((doc["paused"] | false) && callbacks_.onPauseMic) callbacks_.onPauseMic();
  } else if (msgType == "play") {
    const String event = doc["event"] | "";
    const int id = doc["id"].is<int>() ? doc["id"].as<int>() : -1;
    if (callbacks_.onPlayEvent) callbacks_.onPlayEvent(event, id);
  } else if (msgType == "ended") {
    const String reason = doc["reason"] | "";
    connected_ = false;
    active_ = false;
    if (callbacks_.onEnded) callbacks_.onEnded(reason);
  } else if (msgType == "error") {
    const String message = doc["message"] | "Voice error";
    connected_ = false;
    active_ = false;
    if (callbacks_.onError) callbacks_.onError(message);
  }
}
