import { read } from "./run.mjs";

const LOGIN_HELP = `Save your Apple login once, with an app-specific password from account.apple.com:
  xcrun notarytool store-credentials notarytool --apple-id <Apple ID> --team-id <team>`;

/** Everything a release needs from this Mac, checked before the slow work starts. */
export async function findSetup() {
  if (process.platform !== "darwin" || process.arch !== "arm64") throw new Error("Run this on an Apple Silicon Mac.");
  const [identity, notaryProfile] = await Promise.all([findIdentity(), findNotaryProfile(), read("gh", ["auth", "status"])]);
  return { identity, notaryProfile };
}

async function findIdentity() {
  const found = await read("security", ["find-identity", "-v", "-p", "codesigning"]);
  const identity = /^\s*\d+\) ([0-9A-F]{40}) "Developer ID Application:/m.exec(found)?.[1];
  if (!identity) throw new Error("This Mac's keychain has no Developer ID Application certificate.");
  return identity;
}

async function findNotaryProfile() {
  const profile = process.env.BIRDSONG_NOTARY_PROFILE ?? "notarytool";
  await read("xcrun", ["notarytool", "history", "--keychain-profile", profile]).catch((error) => {
    throw new Error(`Apple didn't accept the login saved as ${profile}. ${LOGIN_HELP}\n\n${error.message}`);
  });
  return profile;
}
