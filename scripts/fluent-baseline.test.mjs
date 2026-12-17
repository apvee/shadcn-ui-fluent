import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { readBaseline, inspectContracts, checkContracts } from "./fluent-baseline.mjs";

const baseline = readBaseline();
const current = await inspectContracts();

test("pinned UI source and manifest agree with the reference", () => {
  checkContracts(current);
  const updated = structuredClone(current);
  updated.manifest.hashes["src/components/ui/button.tsx"] = "0".repeat(64);
  assert.throws(() => checkContracts(updated), /manifest/);
  assert.equal(Object.keys(baseline.pages).length, 68);
  assert.equal(current.hooks.count, 200);
});

test("public theme contract is stable", () => {
  const partial = structuredClone(baseline);
  delete partial.tokens;
  assert.throws(() => checkContracts(current, partial), /Incomplete contract/);
  const changed = structuredClone(current);
  changed.inline["color-primary"] = changed.inline["color-secondary"];
  assert.throws(() => checkContracts(changed), /inline/);
  assert.equal(Object.keys(baseline.inline).length, 53);
  assert.equal(Object.keys(baseline.typography).length, 17);
});

test("the published guide and source guide match the CSS entry point", () => {
  const read = path => readFileSync(new URL("../" + path, import.meta.url), "utf8");
  const guide = read("README.md");
  assert.equal(guide, read("theme/README.md"));
  const order = guide.split("\n").find(line => line.startsWith("The entry file loads"));
  assert.deepEqual(Array.from(order.matchAll(/`([a-z.]+\.css)`/g), m => m[1]), baseline.sheets);
  for (const name of ["README.md", "CONTRIBUTING.md", "playground/README.md", "CHANGELOG.md", "registry.json"]) {
    assert.doesNotMatch(read(name), /data-(?:skin|intent|typography|appearance|demo-appearance)\b/, name);
  }
});
