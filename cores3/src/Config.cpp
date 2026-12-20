#include "Config.h"
#include <Preferences.h>

namespace {
constexpr const char* kNamespace = "birdsong";
}

BirdsongConfig loadConfig() {
  Preferences prefs;
  BirdsongConfig config;
  if (!prefs.begin(kNamespace, true)) return config;
  config.ssid = prefs.getString("ssid", "");
  config.password = prefs.getString("pass", "");
  config.host = prefs.getString("host", "");
  config.port = prefs.getUShort("port", 7444);
  config.token = prefs.getString("token", "");
  prefs.end();
  return config;
}

bool saveConfig(const BirdsongConfig& config) {
  Preferences prefs;
  if (!prefs.begin(kNamespace, false)) return false;
  prefs.putString("ssid", config.ssid);
  prefs.putString("pass", config.password);
  prefs.putString("host", config.host);
  prefs.putUShort("port", config.port);
  prefs.putString("token", config.token);
  prefs.end();
  return true;
}

void clearConfig() {
  Preferences prefs;
  if (!prefs.begin(kNamespace, false)) return;
  prefs.clear();
  prefs.end();
}
