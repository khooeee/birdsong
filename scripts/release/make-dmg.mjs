import { copyFileSync, globSync } from "node:fs";
import { basename, join } from "node:path";
import { read, run } from "./run.mjs";

/** Build the Mac app in `source`, sign it and get Apple's approval, so it opens without a warning. The `.dmg` in `out`. */
export async function makeDmg({ source, out, log, identity, notaryProfile, say }) {
  const inSource = { cwd: source, env: { ...process.env, BIRDSONG_SIGNING_IDENTITY: identity } };
  say("building the app");
  await run(log, "npm", ["ci", "--no-audit", "--no-fund"], inSource);
  await run(log, "npm", ["run", "typecheck"], inSource);
  await run(log, "npm", ["run", "make", "--", "--platform=darwin", "--arch=arm64"], inSource);
  await requireMicrophone(join(source, "out", "Birdsong-darwin-arm64", "Birdsong.app"));
  const [made, ...others] = globSync("out/make/dmg/arm64/Birdsong-*.dmg", { cwd: source });
  if (!made || others.length) throw new Error("Expected exactly one .dmg.");
  const dmg = join(out, basename(made));
  copyFileSync(join(source, made), dmg);
  await run(log, "codesign", ["--sign", identity, "--timestamp", dmg]);
  say("waiting for Apple's approval, usually a few minutes");
  await notarize(dmg, notaryProfile);
  await run(log, "xcrun", ["stapler", "staple", dmg]);
  await run(log, "xcrun", ["stapler", "validate", dmg]);
  await run(log, "codesign", ["--verify", "--verbose", dmg]);
  say("done");
  return dmg;
}

/** A signed app without this entitlement can't use the microphone, and nothing else would say so. */
async function requireMicrophone(app) {
  const entitlements = await read("codesign", ["--display", "--xml", "--entitlements", "-", app]);
  if (!/com\.apple\.security\.device\.audio-input<\/key>\s*<true\/>/.test(entitlements)) {
    throw new Error("The signed app is missing the microphone entitlement.");
  }
}

async function notarize(dmg, profile) {
  const login = ["--keychain-profile", profile];
  const { id, status } = JSON.parse(await read("xcrun", ["notarytool", "submit", dmg, ...login, "--wait", "--output-format", "json"]));
  if (status === "Accepted") return;
  const reasons = await read("xcrun", ["notarytool", "log", id, ...login]).catch((error) => error.message);
  throw new Error(`Apple did not approve the .dmg (${status}):\n${reasons}`);
}
