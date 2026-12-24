// Run with node --experimental-strip-types scripts/check-cores3-audio.mjs
// Builds the CoreS3's audio code for this computer and checks that it and the desktop's understand each other.
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test, { after } from "node:test";
import { adpcm } from "../src/main/cores3/adpcm.ts";
import { cores3Packets } from "../src/main/cores3/cores3Packets.ts";

const PACKET_SIZE = 512;
const PER_BLOCK = (PACKET_SIZE - 1 - adpcm.headerBytes) * 2;

const dir = mkdtempSync(join(tmpdir(), "cores3-audio-"));
after(() => rmSync(dir, { recursive: true }));

/** stdin to stdout: `encode` turns PCM16 into blocks of `PER_BLOCK` samples, `decode` turns them back. */
writeFileSync(join(dir, "main.cpp"), `
#include "Adpcm.h"
#include <cstdio>
#include <cstring>
int main(int, char** argv) {
  adpcm::State state;
  int16_t samples[${PER_BLOCK}];
  uint8_t block[${PACKET_SIZE}];
  if (!strcmp(argv[1], "encode")) {
    while (size_t count = fread(samples, 2, ${PER_BLOCK}, stdin)) fwrite(block, 1, adpcm::encode(state, samples, count, block), stdout);
  } else {
    while (size_t bytes = fread(block, 1, adpcm::kHeaderBytes + ${PER_BLOCK / 2}, stdin)) fwrite(samples, 2, adpcm::decode(block, bytes, samples), stdout);
  }
}
`);
const program = join(dir, "codec");
execFileSync("c++", ["-std=c++17", "-Wall", "-Werror", "-Icores3/src", "cores3/src/Adpcm.cpp", join(dir, "main.cpp"), "-o", program]);
const firmware = (mode, input) => new Uint8Array(execFileSync(program, [mode], { input, maxBuffer: 1e8 }));

const bytesOf = (samples) => new Uint8Array(samples.buffer, samples.byteOffset, samples.byteLength);

/** A voice-like tone that swells and fades, with some noise. */
const speech = Int16Array.from({ length: PER_BLOCK * 40 }, (_, i) => {
  const t = i / 24_000;
  const voice = Math.sin(2 * Math.PI * 180 * t) + 0.5 * Math.sin(2 * Math.PI * 900 * t) + 0.2 * Math.sin(2 * Math.PI * 2_600 * t);
  return 9_000 * voice * Math.sin(Math.PI * t) ** 2 + 40 * Math.sin(i * i);
});
/** The same with full-volume clicks, which push the codec to its limits. */
const clicks = speech.map((sample, i) => (i % 9_000 < 3 ? 32_767 : i % 9_000 < 6 ? -32_768 : sample));

function desktopBlocks(samples = speech) {
  const encode = adpcm.encoder();
  return Array.from({ length: samples.length / PER_BLOCK }, (_, i) => encode(samples.subarray(i * PER_BLOCK, (i + 1) * PER_BLOCK)));
}

test("both sides make the same blocks and the same sound", () => {
  for (const samples of [speech, clicks]) {
    const blocks = desktopBlocks(samples);
    const joined = new Uint8Array(Buffer.concat(blocks));
    assert.deepEqual(firmware("encode", bytesOf(samples)), joined);
    const decoded = Buffer.concat(blocks.map((block) => bytesOf(adpcm.decode(block))));
    assert.deepEqual(firmware("decode", joined), new Uint8Array(decoded));
  }
});

test("speech survives at a quarter of the size", () => {
  const blocks = desktopBlocks();
  let signal = 0;
  let noise = 0;
  blocks.forEach((block, b) => adpcm.decode(block).forEach((sample, i) => {
    const original = speech[b * PER_BLOCK + i];
    signal += original ** 2;
    noise += (sample - original) ** 2;
  }));
  const decibels = 10 * Math.log10(signal / noise);
  assert.ok(decibels > 20, `${decibels.toFixed(1)} dB`);
  assert.ok(blocks.reduce((sum, { byteLength }) => sum + byteLength, 0) < speech.byteLength * 0.26);
});

test("a block decodes without the ones before it, and an odd sample count is filled up", () => {
  const blocks = desktopBlocks();
  const all = Buffer.concat(blocks.map((block) => bytesOf(adpcm.decode(block))));
  assert.deepEqual(Buffer.from(bytesOf(adpcm.decode(blocks[7]))), all.subarray(7 * PER_BLOCK * 2, 8 * PER_BLOCK * 2));
  assert.equal(adpcm.decode(adpcm.encoder()(speech.subarray(0, 7))).length, 8);
  assert.equal(adpcm.decode(new Uint8Array(2)).length, 0);
});

test("long JSON is split to fit and joined again, with audio in between", () => {
  const message = { type: "error", message: "Home folder not found: é".repeat(20) };
  const packets = cores3Packets.json(message, 64);
  assert.ok(packets.length > 1 && packets.every(({ byteLength }) => byteLength <= 64));
  const got = [];
  const read = cores3Packets.reader({ json: (value) => got.push(value), audio: (block) => got.push(block.byteLength) });
  packets.forEach((packet, i) => {
    read(packet);
    if (i === 0) read(cores3Packets.audio(new Uint8Array(9)));
  });
  read(new Uint8Array([1, 123]));
  read(new Uint8Array([99, 1, 2]));
  assert.deepEqual(got, [9, message]);
});
