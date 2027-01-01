#pragma once

#include <Arduino.h>

/** The session on screen, which Talk calls. Birdsong picks it: `src/main/cores3/Cores3Sessions.ts`. */
struct ShownSession {
  String title = "Home";
  /** What it is up to, such as "Working". */
  String note;
  /** The note is something to act on. */
  bool attention = false;
  /** Counted from 1. */
  int position = 1;
  int count = 1;

  bool operator==(const ShownSession& other) const {
    return title == other.title && note == other.note && attention == other.attention && position == other.position &&
           count == other.count;
  }
};
