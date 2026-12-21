import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import postcss from "postcss";
import { scopeSection } from "./scope-section.mjs";

test("the section boundary covers Preflight, portal typography and semantic roles", () => {
  const result = scopeSection(`
    @layer theme, base;
    @layer theme { :root, :host { --spacing: .25rem } }
    @layer base {
      html,:host { line-height: 1.5 }
      *, ::before { box-sizing: border-box }
      .fluent[data-apvee-section][data-base-ui-portal] { font-family: var(--fontFamilyBase) }
    }
    :is(.fluent, .fluent [data-token-boundary]) { --primary: var(--colorBrandBackground) }
    .fluent.dark { color-scheme: dark }
    .dark\\:grid:is(:scope.dark *) { display: grid }
  `, "sales");
  const [scope] = postcss.parse(result).nodes;
  assert.equal(scope.name, "scope");
  assert.match(scope.params, /^\(\[data-apvee-section\]\)\s*to\s*\(\[data-apvee-section\]\)$/);
  assert.match(result, /@layer sales-theme/);
  assert.match(result, /@layer sales-base/);
  assert.match(result, /:scope\{--spacing:/);
  assert.match(result, /:scope\[data-apvee-section\]\[data-base-ui-portal\]/);
  assert.match(result, /:scope \[data-token-boundary\]/);
  assert.match(result, /:scope\.dark\{color-scheme:dark/);
  assert.match(result, /:scope\.dark /);
  assert.doesNotMatch(result, /:root|:host/);
});

test("global definitions and references share a namespace without renaming unrelated identifiers", () => {
  const result = scopeSection(`
    @property --tw-test { syntax: "<number>"; inherits: false; initial-value: 0 }
    @keyframes spin { to { --tw-test: 1 } }
    :root { --animate-spin: spin 1s linear infinite }
    .spin { animation: spin var(--duration) linear; opacity: var(--tw-test); grid-area: spin }
    .twice { animation: spin 1s, spin 2s }
    .once { animation-name: spin }
  `, "sales");
  assert.match(result, /@property --sales-tw-test/);
  assert.match(result, /@keyframes sales-spin/);
  assert.match(result, /--animate-spin:sales-spin /);
  assert.match(result, /animation:sales-spin var/);
  assert.match(result, /animation-name:sales-spin/);
  assert.match(result, /animation:[^;}]*sales-spin,[^;}]*sales-spin/);
  assert.match(result, /var\(--sales-tw-test\)/);
  assert.match(result, /grid-area:spin/);
  assert.doesNotMatch(result, /--tw-test/);
});

test("Nova dark overrides cannot match a dark host outside a light section", () => {
  const result = scopeSection(`
    :where(.fluent [data-slot=input])[class~="dark:bg-input/30"]:is(.dark *) { background: white }
  `, "sales");
  assert.match(result, /:is\(:scope\.dark \*\)/);
});

test("rejects nested scopes even in a feature query", () => {
  const source = `@supports (width:calc(1px / 1px * 1rem)) {
    @scope (.list:where(.fluent,.fluent *)) {
      :where(:where(:scope)>:not(:last-child)) { --nova-space-x-reverse:1 }
    }
  }`;
  assert.throws(() => scopeSection(source, "sales"), /Unsupported/);
});

test("rejects unresolved imports, global resources and ambiguous roots", () => {
  for (const source of [
    '@import "tailwindcss";',
    '@font-face{font-family:test;src:url(a.woff)}',
    '@media print { @keyframes spin { to { opacity:0 } } }',
    ':root, .host { color:red }',
    '@scope (.nested) { .test { color:red } }',
    '.dark .test {color:red}',
  ]) assert.throws(() => scopeSection(source, "sales"), /Unsupported/);
  for (const namespace of ["", " ", "9sales", "bad{css}"]) {
    assert.throws(() => scopeSection(".x {color:red}", namespace), /namespace/);
  }
});

test("CLI writes a separate stylesheet and preserves the source", async t => {
  const dir = await mkdtemp(join(tmpdir(), "fluent-section-"));
  t.after(() => rm(dir, { recursive: true, force: true }));
  const input = join(dir, "input.css");
  const output = join(dir, "output.css");
  const source = ".fluent .flex {display:flex}";
  await writeFile(input, source);
  execFileSync(process.execPath, ["scripts/scope-section.mjs", input, output, "sales"]);
  assert.equal(await readFile(input, "utf8"), source);
  assert.equal(await readFile(output, "utf8"), scopeSection(source, "sales"));
});

test("directional utility selectors use the nearest direction, including inside a nested section", () => {
  const result = scopeSection(`
    .fluent .row:is([dir="rtl"], [dir="rtl"] *) { color: red }
    .arrow:where(:is(:lang(ar),:lang(he)),[dir=rtl],[dir=rtl] *) { rotate: 180deg }
    .caption:where([dir=ltr],[dir=ltr] *) { color: blue }
    .ltr:where(:dir(ltr), [dir="ltr"], [dir="ltr"] *) { color: white }
    .rtl:where(:dir(rtl), [dir="rtl"], [dir="rtl"] *) { color: black }
    .label:where(:not(:lang(ar),:lang(he)),[dir=ltr],[dir=ltr] *) { rotate: 45deg }
  `, "sales");
  assert.doesNotMatch(result, /\[dir=|:lang\(/);
  assert.match(result, /:dir\(rtl\)/);
  assert.match(result, /:dir\(ltr\)/);
});

test("qualified section markers still filter roots by their attribute value", () => {
  const result = scopeSection('[data-apvee-section="other"] .item { color:red }', "sales");
  assert.match(result, /:scope\[data-apvee-section=other\] \.item/);
});

test("custom language selectors keep alternatives outside the compiler fallback", () => {
  const result = scopeSection(".x:where(:is(:lang(ar),.custom),[dir=rtl],[dir=rtl] *) { color:red }", "sales");
  assert.match(result, /\.custom/);
});

test("keyframe names cannot collide with animation shorthand keywords", () => {
  for (const name of ["linear", "Ease-In", "infinite", "alternate", "paused", "both", "none", "inherit"]) {
    assert.throws(() => scopeSection(`@keyframes ${name} { to { opacity:0 } }
      .item { animation: spin var(--duration) linear }`, "sales"), /keyframes/i);
  }
});
