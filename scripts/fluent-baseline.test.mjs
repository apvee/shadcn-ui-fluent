import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { readBaseline, inspectContracts, checkContracts } from "./fluent-baseline.mjs";

const baseline = readBaseline();
const current = await inspectContracts();
const read = path => readFileSync(new URL("../" + path, import.meta.url), "utf8");

test("pinned UI source and manifest agree with the reference", () => {
  checkContracts(current);
  const updated = structuredClone(current);
  updated.manifest.hashes["src/components/ui/button.tsx"] = "0".repeat(64);
  assert.throws(() => checkContracts(updated), /manifest/);
  assert.equal(Object.keys(baseline.pages).length, 68);
  assert.equal(current.hooks.count, 207);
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

test("the guide matches the React 18 recipe and CSS entry point", () => {
  const guide = read("README.md");
  assert.ok(guide.includes(read("playground/src/ProjectCombobox.tsx")), "Test the same React 18 recipe as the guide");
  const order = guide.split("\n").find(line => line.startsWith("The entry file loads"));
  assert.deepEqual(Array.from(order.matchAll(/`([a-z.]+\.css)`/g), m => m[1]), baseline.sheets);
});

test("current guidance uses providers and excludes retired styling hooks outside migration notes", () => {
  const guide = read("README.md").replace(/^## Migrating from pre-v1\n[\s\S]*?(?=^## )/m, "");
  const changes = read("CHANGELOG.md").replace(/^### Breaking changes\n[\s\S]*?(?=^#{2,3} )/m, "");
  assert.ok(guide.includes("FluentSectionProvider") && guide.includes("FluentDocumentProvider"));
  const retired = /PortalBoundary|--fluent-|data-(?:skin|intent|typography|appearance|demo-appearance)\b/;
  assert.doesNotMatch(guide, retired, "README.md");
  assert.doesNotMatch(changes, retired, "CHANGELOG.md");
  for (const name of ["CONTRIBUTING.md", "playground/README.md", "registry.json"]) {
    assert.doesNotMatch(read(name), retired, name);
  }
});
