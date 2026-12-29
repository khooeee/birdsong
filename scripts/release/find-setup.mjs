import { read } from "./run.mjs";

const HOST_HELP = "Say which Ubuntu computer builds the .deb, once, with its SSH name:\n  git config birdsong.ubuntuHost <host>";
const LOGIN_HELP = `Save your Apple login once, with an app-specific password from account.apple.com:
  xcrun notarytool store-credentials notarytool --apple-id <Apple ID> --team-id <team>`;

/** Everything a release needs from this Mac and the Ubuntu computer, checked before the slow work starts. */
export async function findSetup() {
  if (process.platform !== "darwin" || process.arch !== "arm64") throw new Error("Run this on an Apple Silicon Mac.");
  const [identity, notaryProfile, ubuntuHost] = await Promise.all([findIdentity(), findNotaryProfile(), findUbuntuHost(), read("gh", ["auth", "status"])]);
  return { identity, notaryProfile, ubuntuHost };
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

async function findUbuntuHost() {
  const host = await read("git", ["config", "birdsong.ubuntuHost"]).catch(() => "");
  if (!host) throw new Error(HOST_HELP);
  await read("ssh", ["-o", "BatchMode=yes", "-o", "ConnectTimeout=10", host, "command -v node npm dpkg fakeroot"]).catch(() => {
    throw new Error(`Can't build on ${host}. It has to be on, let you in over SSH without a password, and have node, dpkg and fakeroot.`);
  });
  return host;
}
