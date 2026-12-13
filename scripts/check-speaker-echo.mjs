// Run with node --experimental-strip-types scripts/check-speaker-echo.mjs
import assert from "node:assert/strict";
import test from "node:test";
import { SpeakerEcho } from "../src/main/voice/direct/SpeakerEcho.ts";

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

test("interruption and route changes invalidate late playback callbacks", () => {
  const echo = new SpeakerEcho();
  echo.setActive(true);
  for (const reset of [() => echo.clear(), () => echo.setActive(false)]) {
    const id = echo.begin();
    echo.align(id, { words: ["First", "choice"], wordEndTimeSeconds: [0.3, 0.7] });
    echo.played(id, 24_000);
    assert.equal(echo.matches("First choice"), true);
    reset();
    echo.played(id, 48_000);
    assert.equal(echo.matches("First choice"), false);
  }
});
