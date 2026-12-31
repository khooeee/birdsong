import { homedir } from "node:os";
import { join } from "node:path";
import { read } from "./run.mjs";

/** Stays open while the screen is locked, unlike the one notarytool uses by default, so a phone can start a release. */
const LOGIN_KEYCHAIN = join(homedir(), "Library", "Keychains", "login.keychain-db");

/** Everything a release needs from this Mac, checked before the slow work starts. */
export async function findSetup() {
  if (process.platform !== "darwin" || process.arch !== "arm64") throw new Error("Run this on an Apple Silicon Mac.");
  const [identity, notaryLogin] = await Promise.all([findIdentity(), findNotaryLogin(), read("gh", ["auth", "status"])]);
  return { identity, notaryLogin };
}

async function findIdentity() {
  const found = await read("security", ["find-identity", "-v", "-p", "codesigning"]);
  const identity = /^\s*\d+\) ([0-9A-F]{40}) "Developer ID Application:/m.exec(found)?.[1];
  if (!identity) throw new Error("This Mac's keychain has no Developer ID Application certificate.");
  return identity;
}

/** The arguments that sign notarytool in to Apple. */
async function findNotaryLogin() {
  const profile = process.env.BIRDSONG_NOTARY_PROFILE ?? "notarytool";
  const login = ["--keychain-profile", profile, "--keychain", LOGIN_KEYCHAIN];
  await read("xcrun", ["notarytool", "history", ...login]).catch((error) => {
    throw new Error(`Couldn't sign in to Apple with the login saved as ${profile} in the login keychain. Save it once, in a terminal, with an app-specific password from account.apple.com:
  xcrun notarytool store-credentials ${profile} --apple-id <Apple ID> --team-id <team> --keychain "${LOGIN_KEYCHAIN}"\n\n${error.message}`);
  });
  return login;
}
