#include "VoiceLink.h"
#include <ArduinoJson.h>

namespace {
// Matches `PROTOCOL_VERSION` in `src/main/cores3/Cores3Link.ts`; raise both when the messages change.
constexpr int kProtocolVersion = 2;

// First byte of every packet; `src/main/cores3/cores3Packets.ts` has the same ones.
constexpr uint8_t kMoreJson = 0;
constexpr uint8_t kLastJson = 1;
constexpr uint8_t kAudio = 2;

// A device that connects but doesn't pair would keep the Mac out.
constexpr unsigned long kGreetingMs = 60000;
// About three seconds of mic audio at the usual packet size.
constexpr size_t kMaxWaitingPackets = 48;
constexpr size_t kMaxJsonBytes = 8192;
}

void VoiceLink::begin(VoiceLinkCallbacks callbacks) {
  callbacks_ = std::move(callbacks);
  bluetooth_.begin();
}

void VoiceLink::loop() {
  const uint32_t connection = bluetooth_.connection();
  if (connection != connection_) reset(connection);
  if (!connection_) return;

  while (const size_t size = bluetooth_.receive(packet_)) handlePacket(packet_, size);
  flush();
  if (!ready_ && millis() - connectedAtMs_ > kGreetingMs) bluetooth_.disconnect();
}

void VoiceLink::reset(uint32_t connection) {
  const bool wasReady = ready_;
  connection_ = connection;
  connectedAtMs_ = millis();
  ready_ = false;
  stepping_ = false;
  json_.clear();
  outbox_.clear();
  micState_ = adpcm::State{};
  // Skip what the last connection left behind. A new one needs several round trips before its first packet.
  while (bluetooth_.receive(packet_)) {}
  if (wasReady && callbacks_.onLost) callbacks_.onLost();
}

void VoiceLink::sendStep(int by, bool inCall) {
  stepping_ = true;
  char json[48];
  snprintf(json, sizeof(json), "{\"type\":\"step\",\"by\":%d,\"call\":%s}", by, inCall ? "true" : "false");
  sendJson(json);
}

void VoiceLink::sendMicPaused(bool paused) {
  sendJson(paused ? "{\"type\":\"mic\",\"paused\":true}" : "{\"type\":\"mic\",\"paused\":false}");
}

void VoiceLink::sendConsumed(uint32_t samples) {
  char json[48];
  snprintf(json, sizeof(json), "{\"type\":\"consumed\",\"frames\":%lu}", static_cast<unsigned long>(samples));
  sendJson(json);
}

void VoiceLink::sendAudio(const int16_t* samples, size_t count) {
  if (!ready_) return;
  const size_t perPacket = (bluetooth_.packetSize() - 1 - adpcm::kHeaderBytes) * 2;
  for (size_t at = 0; at < count; at += perPacket) {
    // Bluetooth can't keep up: skip new audio rather than fall further behind.
    if (outbox_.size() >= kMaxWaitingPackets) return;
    const size_t take = (count - at < perPacket ? count - at : perPacket) & ~size_t{1};
    std::vector<uint8_t> packet(1 + adpcm::kHeaderBytes + take / 2);
    packet[0] = kAudio;
    adpcm::encode(micState_, samples + at, take, packet.data() + 1);
    outbox_.push_back(std::move(packet));
  }
  flush();
}

/** Every message this device sends fits in one packet. */
void VoiceLink::sendJson(const char* json) {
  if (!connection_) return;
  const size_t size = strlen(json);
  std::vector<uint8_t> packet(1 + size);
  packet[0] = kLastJson;
  memcpy(packet.data() + 1, json, size);
  outbox_.push_back(std::move(packet));
  flush();
}

void VoiceLink::flush() {
  while (!outbox_.empty() && bluetooth_.send(outbox_.front().data(), outbox_.front().size())) outbox_.pop_front();
}

void VoiceLink::handlePacket(const uint8_t* packet, size_t size) {
  const uint8_t* body = packet + 1;
  const size_t length = size - 1;
  if (packet[0] == kAudio) {
    const size_t count = adpcm::decode(body, length, samples_);
    if (count > 0 && callbacks_.onAudio) callbacks_.onAudio(samples_, count);
  } else if (packet[0] == kMoreJson || packet[0] == kLastJson) {
    if (json_.size() + length <= kMaxJsonBytes) json_.append(reinterpret_cast<const char*>(body), length);
    if (packet[0] == kLastJson) {
      handleJson();
      json_.clear();
    }
  }
}

void VoiceLink::handleJson() {
  JsonDocument doc;
  if (deserializeJson(doc, json_)) return;
  const String type = doc["type"] | "";
  if (type == "hello") {
    // Birdsong checks the version, and tells the user when this software is out of date.
    char json[64];
    snprintf(json, sizeof(json), "{\"type\":\"ready\",\"version\":%d,\"packet\":%u}", kProtocolVersion,
             static_cast<unsigned>(bluetooth_.packetSize()));
    sendJson(json);
    ready_ = (doc["version"] | 0) == kProtocolVersion;
  } else if (type == "session") {
    stepping_ = false;
    ShownSession session;
    session.title = doc["title"] | "";
    session.note = doc["note"] | "";
    session.attention = doc["attention"] | false;
    session.position = doc["position"] | 1;
    session.count = doc["count"] | 1;
    if (callbacks_.onSession) callbacks_.onSession(session);
  } else if (stepping_) {
    return;
  } else if (type == "open") {
    if (callbacks_.onOpen) callbacks_.onOpen();
  } else if (type == "activity") {
    if (callbacks_.onActivity) callbacks_.onActivity(doc["activity"] | "idle");
  } else if (type == "mic") {
    if ((doc["paused"] | false) && callbacks_.onPauseMic) callbacks_.onPauseMic();
  } else if (type == "play") {
    if (callbacks_.onPlayEvent) callbacks_.onPlayEvent(doc["event"] | "");
  } else if (type == "ended") {
    if (callbacks_.onEnded) callbacks_.onEnded();
  } else if (type == "error") {
    if (callbacks_.onError) callbacks_.onError(doc["message"] | "Voice error");
  }
}
