// Run with node --experimental-strip-types scripts/check-speaker-echo.mjs
import assert from "node:assert/strict";
import test from "node:test";
import { SpeakerEcho } from "../src/main/voice/direct/SpeakerEcho.ts";

/** An active echo that has aligned one reply and played `samples` of it. */
function playedEcho(words, wordEndTimeSeconds, samples) {
  const echo = new SpeakerEcho();
  echo.setActive(true);
  const id = echo.begin();
  echo.align(id, { words, wordEndTimeSeconds });
  echo.played(id, samples);
  return { echo, id };
}

test("a short echo must be contiguous, played and recent", (t) => {
  t.mock.timers.enable({ apis: ["Date"] });
  const echo = new SpeakerEcho();
  assert.equal(echo.begin(), undefined);
  echo.setActive(true);
  const id = echo.begin();
  echo.align(id, { words: ["All", "set.", "Let’s", "start."], wordEndTimeSeconds: [0.2, 0.5, 1.1, 1.5] });
  assert.equal(echo.matches("All set."), false);
  echo.played(id, 12_000);
  assert.equal(echo.matches("All set."), true);
  assert.equal(echo.matches("Let's start."), false);
  t.mock.timers.tick(1_000);
  echo.played(id, 36_000);
  assert.equal(echo.matches("Let's start."), true);
  for (const text of ["Start.", "Set all.", "All start.", "Let's start over.", "No, all set."]) {
    assert.equal(echo.matches(text), false, text);
  }
  t.mock.timers.tick(1_200);
  assert.equal(echo.matches("All set."), false);
  t.mock.timers.tick(1_000);
  assert.equal(echo.matches("Let's start."), false);
});

test("speech can cross alignment chunks and spell out a number", () => {
  const echo = new SpeakerEcho();
  echo.setActive(true);
  const id = echo.begin();
  echo.align(id, { words: ["It", "took"], wordEndTimeSeconds: [0.1, 0.3] });
  echo.align(id, { words: ["~35", "minutes."], wordEndTimeSeconds: [1.2, 1.8] });
  echo.played(id, 48_000);
  assert.equal(echo.matches("It took around thirty-five minutes."), true);
  assert.equal(echo.matches("It took thirty-six minutes."), false);
});

test("duration inflections can vary but the quantity must match", () => {
  const { echo } = playedEcho(["A", "120-years", "cycle."], [0.1, 1, 1.5], 36_000);
  assert.equal(echo.matches("A 120 year cycle."), true);
  assert.equal(echo.matches("A 121 year cycle."), false);
});

test("interruption keeps only recent played words, and a route change clears them", (t) => {
  t.mock.timers.enable({ apis: ["Date"] });
  const { echo, id } = playedEcho(["First", "choice.", "Next", "one."], [0.3, 0.7, 1.3, 1.7], 24_000);
  echo.interrupt();
  t.mock.timers.tick(500);
  echo.played(id, 48_000);
  assert.equal(echo.matches("First choice"), true);
  assert.equal(echo.matches("Next one"), false);
  echo.setActive(false);
  assert.equal(echo.matches("First choice"), false);
});

test("resuming after a playback gap does not revive a stale phrase", (t) => {
  t.mock.timers.enable({ apis: ["Date"] });
  const { echo, id } = playedEcho(["All", "done.", "Go", "ahead."], [0.2, 0.5, 0.8, 1], 12_000);
  t.mock.timers.tick(4_000);
  echo.played(id, 24_000);
  assert.equal(echo.matches("All done."), false);
  assert.equal(echo.matches("Go ahead."), true);
});
