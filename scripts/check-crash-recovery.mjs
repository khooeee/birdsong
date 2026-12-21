// Run with node --experimental-strip-types scripts/check-crash-recovery.mjs
import assert from "node:assert/strict";
import { once } from "node:events";
import test from "node:test";
import { CrashRecovery } from "../src/main/lifecycle/CrashRecovery.ts";

test("a closed pipe relaunches once with the original arguments and restart count", async (t) => {
  const recovery = new CrashRecovery([
    process.execPath, "-e",
    `process.exit(process.argv[1] === "a b '$HOME'" && process.env.BIRDSONG_RECOVERY_ATTEMPT === "1" ? 42 : 1)`,
    "a b '$HOME'",
  ]);
  t.after(() => recovery.set(false));
  recovery.set(true);
  const helper = recovery.helper;
  recovery.set(true);
  assert.equal(recovery.helper, helper);
  const exit = once(helper, "exit");
  // The kernel closes the main process's end of the pipe on a crash.
  helper.stdin.end();
  assert.deepEqual(await exit, [42, null]);
});

test("turning off mobile access or quitting cancels the helper", async () => {
  const recovery = new CrashRecovery(["/bin/false"]);
  assert.equal(recovery.armed, false);
  recovery.set(true);
  const exit = once(recovery.helper, "exit");
  recovery.set(false);
  assert.equal(recovery.armed, false);
  assert.deepEqual(await exit, [null, "SIGTERM"]);
});

test("three quick restarts stop the loop until a minute of stable service", (t) => {
  t.mock.timers.enable({ apis: ["setTimeout"] });
  process.env.BIRDSONG_RECOVERY_ATTEMPT = "3";
  const recovery = new CrashRecovery(["/bin/false"]);
  t.after(() => recovery.set(false));
  assert.equal(process.env.BIRDSONG_RECOVERY_ATTEMPT, undefined);
  recovery.set(true);
  assert.equal(recovery.armed, false);
  t.mock.timers.tick(60_000);
  assert.equal(recovery.armed, true);
});

test("disabling recovery cancels a pending reset", (t) => {
  t.mock.timers.enable({ apis: ["setTimeout"] });
  process.env.BIRDSONG_RECOVERY_ATTEMPT = "1";
  const recovery = new CrashRecovery(["/bin/false"]);
  recovery.set(true);
  assert.equal(recovery.armed, true);
  recovery.set(false);
  t.mock.timers.tick(60_000);
  assert.equal(recovery.armed, false);
});
