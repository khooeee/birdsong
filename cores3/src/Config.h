#pragma once

#include <Arduino.h>

struct BirdsongConfig {
  String ssid;
  String password;
  String host;
  uint16_t port = 7444;
  String token;

  bool hasWifi() const { return ssid.length() > 0; }
  bool hasServer() const { return host.length() > 0 && port > 0 && token.length() > 0; }
  bool isComplete() const { return hasWifi() && hasServer(); }
};

BirdsongConfig loadConfig();
bool saveConfig(const BirdsongConfig& config);
void clearConfig();
