import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { readBaseline, inspectContracts, checkContracts, checkHooks } from "./fluent-baseline.mjs";

const baseline = readBaseline();
const current = await inspectContracts();
const read = path => readFileSync(new URL("../" + path, import.meta.url), "utf8");

test("the v1 class reference covers exactly the 51 Fluent classes in the registry", () => {
  const { css } = JSON.parse(read("registry.json")).items[0];
  const classes = new Set(Array.from(JSON.stringify(css).matchAll(/(?:\.|@utility )(fluent-[\w-]+)/g), match => match[1]));
  const reference = read("README.md").split("## Fluent classes\n")[1].split("\n## ")[0];
  const documented = new Set(reference.match(/\bfluent-[\w-]+/g));
  assert.equal(classes.size, 51);
  assert.deepEqual(documented, classes);
});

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

for (const name of ["bg-transparent", "border-input", "disabled:opacity-50", "focus-visible:ring-3"]) {
  test(`Input must keep ${name} even when other fields still use it`, () => {
    const input = read("playground/src/components/ui/input.tsx").replace(name, "");
    assert.throws(() => checkHooks({ input }), { message: new RegExp(`Missing class ${name} .*\\binput\\b`) });
  });
}

test("AlertDialogFooter cannot supply the padding of AlertDialogContent", () => {
  const dialog = read("playground/src/components/ui/alert-dialog.tsx").replace("p-4 text-popover", "text-popover");
  assert.throws(() => checkHooks({ "alert-dialog": dialog }), /Missing class p-4 .*alert-dialog-content/);
});

test("Badge and Button must each supply the link variant classes", () => {
  const badge = read("playground/src/components/ui/badge.tsx").replace("text-primary underline-offset-4", "underline-offset-4");
  assert.throws(() => checkHooks({ badge }), /Missing class text-primary .*badge/);
});

test("classes outside the Input element cannot satisfy a theme selector", () => {
  const input = read("playground/src/components/ui/input.tsx").replace("bg-transparent", "");
  assert.throws(() => checkHooks({ input: input + '\nconst other = "bg-transparent"\n' }), /Missing class bg-transparent .*input/);
});

test("a second module using the input slot cannot hide a missing Input class", () => {
  const input = read("playground/src/components/ui/input.tsx").replace("border-input", "");
  const textarea = read("playground/src/components/ui/textarea.tsx") + '\nconst other = <input data-slot="input" className="border-input" />\n';
  assert.throws(() => checkHooks({ input, textarea }), /Missing class border-input .*input/);
});

test("the guide uses the tested React 18 recipe", () => {
  assert.ok(read("README.md").includes(read("playground/src/introduction/ProjectCombobox.tsx")));
});

test("current guidance uses providers and excludes retired styling hooks outside migration notes", () => {
  const guide = read("README.md").replace(/^## Migrating[^\n]*\n[\s\S]*?(?=^## )/m, "");
  const changes = read("CHANGELOG.md").replace(/^### Breaking changes\n[\s\S]*?(?=^#{2,3} )/m, "");
  assert.ok(guide.includes("FluentSectionProvider") && guide.includes("FluentDocumentProvider"));
  const retired = /PortalBoundary|--fluent-|data-(?:skin|intent|typography|appearance|demo-appearance)\b/;
  assert.doesNotMatch(guide, retired, "README.md");
  assert.doesNotMatch(changes, retired, "CHANGELOG.md");
  for (const name of ["CONTRIBUTING.md", "theme/README.md", "playground/README.md", "registry.json"]) {
    assert.doesNotMatch(read(name), retired, name);
  }
});
