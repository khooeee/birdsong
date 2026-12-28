import { resolve } from "node:path";
import { parseArgs } from "node:util";
import type { KeyChange } from "../requests/ServerRequests";
import { askRunning } from "./askRunning";
import type { Command } from "./Command";
import { readSecret } from "./readSecret";
import { UsageError } from "./UsageError";

const options = {
  remove: { type: "boolean", default: false },
  "key-id": { type: "string" },
  "team-id": { type: "string" },
} as const;

export const keyCommand: Command = {
  usage: [
    "key voice",
    "key iphone <file.p8> [--key-id <id>] [--team-id <id>]",
    "key android <file.json>",
    "key voice|iphone|android --remove",
  ].join("\n"),
  help: "Save the Inworld API key for voice, or the APNs or Firebase key for phone alerts.",
  async run(args) {
    const { values, positionals } = parseArgs({ args, allowPositionals: true, options });
    const [key, file, ...rest] = positionals;
    if (rest.length || (values.remove && file)) throw new UsageError("Too many arguments.");
    await askRunning("setKey", await keyChange(key, file, values));
    console.log(values.remove ? "Removed." : "Saved.");
  },
};

type Values = { remove?: boolean; "key-id"?: string; "team-id"?: string };

async function keyChange(key: string | undefined, file: string | undefined, values: Values): Promise<KeyChange> {
  if (key === "voice") {
    if (file) throw new UsageError("Leave the key out: you're asked for it, so it stays out of your shell's history.");
    if (values.remove) return { key, value: null };
    const value = await readSecret("Inworld API key: ");
    if (!value) throw new Error("No key was given, so nothing changed.");
    return { key, value };
  }
  if (key !== "iphone" && key !== "android") throw new UsageError("Say which key: voice, iphone or android.");
  if (!file && !values.remove) throw new UsageError("Say which file has the key.");
  const path = file ? resolve(file) : null;
  if (key === "android") return { key, path };
  const { "key-id": apnsKeyId, "team-id": apnsTeamId } = values;
  return { key, path, ids: { ...(apnsKeyId && { apnsKeyId }), ...(apnsTeamId && { apnsTeamId }) } };
}
