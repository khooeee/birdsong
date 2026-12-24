#pragma once

#include <Preferences.h>

/** Earlier versions saved the home Wi-Fi password and a Birdsong token here. Nothing uses them now. */
inline void clearOldWifiSettings() {
  Preferences prefs;
  if (!prefs.begin("birdsong", false)) return;
  prefs.clear();
  prefs.end();
}
