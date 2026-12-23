import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { parseOH2M, generateOH2M, sha256 } from "../src/utils/oh2mParser.js";

const read = (path) => readFileSync(new URL(path, import.meta.url), "utf8");
const FILE = /---oh2m-v0\.1\.1---[\s\S]*?---oh2m-end---/;
const nodeHash = (s) => createHash("sha256").update(s).digest("hex");

const answers = { 1: { answered: true, value: 1 }, 9: { answered: true, value: 0 } };
const good = generateOH2M({ name: "A" }, [{ patternId: 5, answers }]);
const status = (text) => parseOH2M(text).status;

test("generated files round-trip", () => {
  const result = parseOH2M(good);
  assert.deepEqual(result.errors, []);
  assert.equal(result.status, "VALID");
  assert.deepEqual(result.layer2.chunks[0].decodedValues, { 1: 1, 9: 0 });
});

test("the README sample is valid", () => {
  assert.deepEqual(parseOH2M(read("../../README.md").match(FILE)[0]).errors, []);
});

test("the full sample in the spec is valid", () => {
  const spec = read("../../spec/OH2M-Specification-v0.1.1.md").replaceAll("`", "");
  const sample = [...spec.matchAll(new RegExp(FILE, "g"))].map((m) => m[0]).find((s) => s.includes("chunk: 2"));
  const result = parseOH2M(sample);
  assert.deepEqual(result.errors, []);
  assert.equal(result.layer2.chunks.length, 2);
});

test("the site's sample files behave as labelled", () => {
  const [valid, tampered] = [...read("../src/components/FileValidator.jsx").matchAll(new RegExp(FILE, "g"))].map((m) => m[0]);
  assert.deepEqual(parseOH2M(valid).errors, []);
  assert.equal(status(tampered), "SUSPECT");
  assert.equal(valid.match(/sha256: (\w+)/)[1], nodeHash(valid.split("[LAYER:3]")[0]));
});

test("cut-off or malformed fields are INVALID and never decoded", () => {
  const broken = {
    "short bits": good.replace(/bits: [01]+/, "bits: 0101"),
    "missing bits": good.replace(/bits: .*\n/, ""),
    "non-binary bits": good.replace(/bits: [01]/, "bits: 2"),
    "short mask": good.replace(/mask: [0-9a-f]+/, "mask: 7f"),
    "long mask": good.replace(/mask: ([0-9a-f]+)/, "mask: $10000"),
    "missing mask": good.replace(/mask: .*\n/, ""),
    "short manifest": good.replace(/manifest: [0-9a-f]+/, "manifest: 04"),
    "reserved mask bit": good.replace(/mask: ./, "mask: f"),
  };
  for (const [name, text] of Object.entries(broken)) {
    assert.notEqual(text, good, name);
    const result = parseOH2M(text);
    assert.equal(result.status, "INVALID", name);
    assert.deepEqual(result.layer2.chunks[0].decodedValues, {}, name);
  }
});

test("a manifest that doesn't match the chunks is SUSPECT", () => {
  assert.equal(status(good.replace(/manifest: [0-9a-f]+/, `manifest: ${"0".repeat(64)}`)), "SUSPECT");
});

test("implementer patterns may use all 256 bits", () => {
  const file = generateOH2M({ name: "A" }, [{ patternId: 17, answers }]);
  assert.equal(status(file.replace("bits: ", "bits: 1")), "VALID");
  assert.equal(status(good.replace("bits: ", "bits: 1")), "INVALID");
});

test("sha256 matches node:crypto", () => {
  for (const s of ["", "abc", "é", "😀", "a".repeat(55), "a".repeat(56), "a".repeat(64), "a".repeat(1000)]) {
    assert.equal(sha256(s), nodeHash(s));
  }
});

test("the spec's worked example decodes to Yes, No, Yes", () => {
  const spec = read("../../spec/OH2M-Specification-v0.1.1.md");
  const sample = spec.slice(spec.indexOf("4.12 Decoding Rule")).match(FILE)[0];
  const result = parseOH2M(sample);
  assert.equal(result.status, "VALID");
  assert.deepEqual(result.layer2.chunks[0].decodedValues, { 1: 1, 2: 0, 3: 1 });
  assert.equal(sample.match(/sha256: (\w+)/)[1], nodeHash(sample.split("[LAYER:3]")[0]));
});

test("an unknown version is flagged and Layer 2 is not decoded", () => {
  for (const header of ["---oh2m-v0.2---", "---oh2m-v1.0-beta---"]) {
    const result = parseOH2M(good.replace("---oh2m-v0.1.1---", header));
    assert.equal(result.status, "UNKNOWN_VERSION");
    assert.equal(result.layer2, null);
    assert.equal(result.layer1.name, "A");
    assert.match(result.errors[0], /only knows 0\.1\.1/);
  }
});
