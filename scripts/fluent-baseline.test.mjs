import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { readBaseline, inspectContracts, checkContracts, checkHooks } from "./fluent-baseline.mjs";

const baseline = readBaseline();
const current = await inspectContracts();
const read = path => readFileSync(new URL("../" + path, import.meta.url), "utf8");

test("pinned UI source and manifest agree with the reference", () => {
  checkContracts(current);
  const updated = structuredClone(current);
  updated.manifest.hashes["src/components/ui/button.tsx"] = "0".repeat(64);
  assert.throws(() => checkContracts(updated), /manifest/);
  assert.equal(Object.keys(baseline.pages).length, 68);

});

test("selectors still match Nova slots and default classes after an upstream update", () => {
  checkHooks();
  const input = read("playground/src/components/ui/input.tsx");
  const button = read("playground/src/components/ui/button.tsx");
  assert.throws(() => checkHooks({ input: input.replace('data-slot="input"', 'data-slot="editor"') }), /Missing slot input\b/);
  assert.throws(() => checkHooks({ button: button.replace("hover:bg-primary/80", "hover:bg-primary") }), /Missing class hover:bg-primary\/80/);
});

test("the guide uses the tested React 18 recipe", () => {
  assert.ok(read("README.md").includes(read("playground/src/ProjectCombobox.tsx")));
});

test("current guidance uses providers and excludes retired styling hooks outside migration notes", () => {
  const guide = read("README.md").replace(/^## Migrating[^\n]*\n[\s\S]*?(?=^## )/m, "");
  const changes = read("CHANGELOG.md").replace(/^### Breaking changes\n[\s\S]*?(?=^#{2,3} )/m, "");
  assert.ok(guide.includes("FluentSectionProvider") && guide.includes("FluentDocumentProvider"));
  const retired = /PortalBoundary|--fluent-|data-(?:skin|intent|typography|appearance|demo-appearance)\b/;
  assert.doesNotMatch(guide, retired, "README.md");
  assert.doesNotMatch(changes, retired, "CHANGELOG.md");
  for (const name of ["CONTRIBUTING.md", "playground/README.md", "registry.json"]) {
    assert.doesNotMatch(read(name), retired, name);
  }
});
