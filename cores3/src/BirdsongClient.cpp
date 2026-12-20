#include "BirdsongClient.h"
#include <ArduinoJson.h>
#include <HTTPClient.h>
#include <WiFi.h>

HomeSessionInfo fetchHomeSession(const BirdsongConfig& config) {
  HomeSessionInfo info;
  if (WiFi.status() != WL_CONNECTED) {
    info.error = "Wi-Fi not connected";
    return info;
  }
  if (!config.hasServer()) {
    info.error = "Run USB setup first";
    return info;
  }

  WiFiClient client;
  HTTPClient http;
  const String url = "http://" + config.host + ":" + String(config.port) + "/home";
  http.setConnectTimeout(4000);
  http.setTimeout(10000);
  if (!http.begin(client, url)) {
    info.error = "Could not reach Mac";
    return info;
  }
  http.addHeader("Authorization", "Bearer " + config.token);
  const int code = http.GET();
  const String body = http.getString();
  http.end();

  if (code <= 0) {
    info.error = "Cannot reach Birdsong";
    return info;
  }

  JsonDocument doc;
  const DeserializationError err = deserializeJson(doc, body);
  if (code != 200) {
    if (!err && doc["error"].is<const char*>()) {
      info.error = doc["error"].as<const char*>();
    } else if (code == 401) {
      info.error = "Pairing link rejected";
    } else {
      info.error = "HTTP " + String(code);
    }
    return info;
  }
  if (err || !doc["id"].is<const char*>()) {
    info.error = "Bad /home response";
    return info;
  }

  info.id = doc["id"].as<const char*>();
  info.title = doc["title"].is<const char*>() ? doc["title"].as<const char*>() : "Home";
  return info;
}
