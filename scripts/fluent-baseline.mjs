import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { readFileSync, readdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import postcss from "postcss";
import selectors from "postcss-selector-parser";
import { generate, verify } from "../playground/scripts/reference/generate.mjs";

const root = new URL("../", import.meta.url);
const read = path => readFileSync(new URL(path, root), "utf8");
const sha = value => createHash("sha256").update(value).digest("hex");
const canonical = value => Array.isArray(value) ? value.map(canonical) :
  value && typeof value === "object"
    ? Object.fromEntries(Object.keys(value).sort().map(key => [key, canonical(value[key])]))
    : value;
const digest = value => sha(JSON.stringify(canonical(value)));

/** @typedef {ReturnType<typeof inspectContracts>} FluentContract */
/** @returns {FluentContract} */
export function readBaseline() {
  return JSON.parse(read("scripts/fixtures/fluent-contract.json"));
}

function filesUnder(dir) {
  return readdirSync(new URL(dir, root), { recursive: true, withFileTypes: true })
    .filter(entry => entry.isFile())
    .map(entry => entry.parentPath.slice(fileURLToPath(root).length) + "/" + entry.name)
    .sort();
}

function stockContract(sheets) {
  const manifest = JSON.parse(read("playground/src/demos/registry-install.json"));
  const files = filesUnder("playground/src/components/ui");
  const hashes = {};
  const slots = [];
  for (const file of files) {
    const source = read(file);
    hashes[file.slice("playground/".length)] = sha(source);
    const names = source.matchAll(/(?:data-slot=|\bslot: )"([^"]+)"/g);
    for (const name of new Set(Array.from(names, match => match[1]))) slots.push([file, name]);
  }
  assert.deepEqual(hashes, manifest.hashes, "UI files differ from pinned manifest");
  const hooks = [];
  for (const sheet of sheets) {
    const targets = new Set();
    postcss.parse(read("theme/css/" + sheet)).walkRules(rule => {
      if (!rule.selector.includes("data-slot")) return;
      selectors().astSync(rule.selector).walkAttributes(attr => {
        if (attr.attribute === "data-slot" && attr.operator === "=") targets.add(attr.value);
      });
    });
    for (const [file, name] of slots) {
      if (targets.has(name)) hooks.push([file, name, sheet]);
    }
  }
  const copies = ["upstream", "audit-upstream"].flatMap(dir =>
    filesUnder("playground/src/demos/" + dir).map(file => [file, sha(read(file))]));
  return { manifest, copies: digest(copies), hooks: { count: hooks.length, digest: digest(hooks) } };
}

function pageContract() {
  const reference = generate();
  verify(reference);
  return Object.fromEntries(Object.entries(reference.pages).map(([name, page]) => {
    const parts = page.parts.map(part => ({
      name: part.name,
      props: [...part.props, ...(reference.shared[part.group] ?? [])]
        .map(({ name, type, default: value, source }) => ({ name, type, value, source }))
        .sort((a, b) => a.name < b.name ? -1 : a.name === b.name ? 0 : 1),
    }));
    return [name, digest(parts)];
  }));
}

// Source text, selectors and generated CSS come from independent inputs.
// Never refresh the reviewed snapshot as a side effect of a build.
export function inspectContracts() {
  const sheets = Array.from(read("theme/css/tailwind.css").matchAll(/@import "\.\/(.+?)";/g), m => m[1]);
  const generated = postcss.parse(read("theme/css/fluent.generated.css"));
  const inline = {};
  const typography = {};
  generated.walkAtRules("theme", rule => {
    if (rule.params === "inline") rule.walkDecls(d => { inline[d.prop.slice(2)] = d.value; });
  });
  generated.walkAtRules("utility", rule => {
    if (!rule.params.startsWith("fluent-type-")) return;
    const values = typography[rule.params] = {};
    rule.walkDecls(d => { values[d.prop] = d.value; });
  });
  const report = JSON.parse(execFileSync(process.execPath, ["theme/scripts/generate-theme.ts", "--report"],
    { cwd: root, encoding: "utf8" }));
  // The internal identifiers can change independently of the provider contract.
  const { references, semanticTokens, defaults, palette, shadows, radius, tailwindTokens } = report;
  const tokens = digest({ references, semanticTokens, defaults, palette, shadows, radius, tailwindTokens });
  const revisions = {
    audited: "b3b291deb5d53e12d614257ecabc35f7521f83f3",
    previous: "8deb0624e325cb787ccf9b05b53bba8df7c74557",
  };
  return { revisions, ...stockContract(sheets), sheets, tokens, inline, typography, pages: pageContract() };
}

export function checkContracts(actual, expected = readBaseline()) {
  assert.deepEqual(Object.keys(actual).sort(), Object.keys(expected).sort(), "Incomplete contract");
  for (const key of Object.keys(expected)) {
    assert.deepEqual(actual[key], expected[key], `Unexpected change in ${key}`);
  }
}
