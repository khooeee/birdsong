#pragma once

#include <Arduino.h>
#include "Config.h"

class SerialSetup {
 public:
  bool poll(BirdsongConfig& config);

 private:
  String buffer_;
  bool handleLine(const String& line, BirdsongConfig& config);
};
