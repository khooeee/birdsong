#pragma once

#include <Arduino.h>
#include "Config.h"

struct HomeSessionInfo {
  String id;
  String title;
  String error;
  bool ok() const { return id.length() > 0 && error.length() == 0; }
};

/** Fetches the Home session ID over the LAN link (starting Home on desktop if needed). */
HomeSessionInfo fetchHomeSession(const BirdsongConfig& config);
