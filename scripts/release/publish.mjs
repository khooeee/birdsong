import { read } from "./run.mjs";

/** Push the version commit in `source` with its tag, then create the GitHub Release with the `dmg`. */
export async function publish({ source, version, dmg }) {
  const tag = `v${version}`;
  const git = (...args) => read("git", args, { cwd: source });
  await git("tag", "-a", tag, "-m", version);
  try {
    // Both or neither, and neither when main has moved on since the build.
    await git("push", "--atomic", "origin", "HEAD:refs/heads/main", `refs/tags/${tag}`);
  } catch (error) {
    await git("tag", "-d", tag);
    throw new Error(`Nothing was published. If main changed meanwhile, run this again.\n${error.message}`);
  }
  const create = ["release", "create", tag, dmg, "--verify-tag", "--title", tag, "--generate-notes"];
  try {
    return await read("gh", create, { cwd: source });
  } catch (error) {
    throw new Error(`${tag} is pushed, but its release page isn't there yet. Finish with:\n  gh ${create.join(" ")}\n\n${error.message}`);
  }
}
