#include "SerialSetup.h"
#include <ArduinoJson.h>

namespace {
constexpr size_t kMaxLineLength = 1024;
}

bool SerialSetup::poll(BirdsongConfig& config) {
  bool updated = false;
  while (Serial.available() > 0) {
    const char ch = static_cast<char>(Serial.read());
    if (ch == '\r') continue;
    if (ch == '\n') {
      if (buffer_.length() > 0) {
        if (handleLine(buffer_, config)) updated = true;
        buffer_ = "";
      }
      continue;
    }
    if (buffer_.length() < kMaxLineLength) buffer_ += ch;
  }
  return updated;
}

bool SerialSetup::handleLine(const String& line, BirdsongConfig& config) {
  if (line == "STATUS") {
    Serial.printf("OK ssid=%s host=%s port=%u configured=%d\n",
                  config.ssid.c_str(),
                  config.host.c_str(),
                  config.port,
                  config.isComplete() ? 1 : 0);
    return false;
  }
  if (line == "CLEAR") {
    clearConfig();
    config = BirdsongConfig{};
    Serial.println("OK cleared");
    return true;
  }
  if (!line.startsWith("SETUP ")) {
    Serial.println("ERR unknown command");
    return false;
  }

  JsonDocument doc;
  const DeserializationError err = deserializeJson(doc, line.c_str() + 6);
  if (err) {
    Serial.printf("ERR invalid json: %s\n", err.c_str());
    return false;
  }

  BirdsongConfig next = config;
  if (doc["ssid"].is<const char*>()) next.ssid = doc["ssid"].as<const char*>();
  if (doc["password"].is<const char*>()) next.password = doc["password"].as<const char*>();
  if (doc["host"].is<const char*>()) next.host = doc["host"].as<const char*>();
  if (doc["port"].is<uint16_t>()) next.port = doc["port"].as<uint16_t>();
  if (doc["token"].is<const char*>()) next.token = doc["token"].as<const char*>();

  if (!next.isComplete()) {
    Serial.println("ERR missing ssid, host, port, or token");
    return false;
  }
  if (!saveConfig(next)) {
    Serial.println("ERR failed to save config");
    return false;
  }
  config = next;
  Serial.println("OK saved");
  return true;
}
