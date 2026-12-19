import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync, readdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { verifyCatalog } from "./fixtures/nova-fluent/catalog.mjs";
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

// Keep failures actionable even after a deliberate update of the pinned hashes.
// Resolve slots from both JSX and Base UI's useRender state.
export function checkHooks(replacements = {}) {
  const sources = new Map();
  for (const file of filesUnder("playground/src/components/ui")) {
    const name = file.split("/").at(-1).slice(0, -4);
    const source = replacements[name] ?? read(file);
    const classes = new Set(source.split(/[\s"]/));
    for (const [, slot] of source.matchAll(/(?:data-slot=|\bslot: )"([^"]+)"/g)) {
      sources.set(slot, classes);
    }
  }

  const { css } = JSON.parse(read("registry.json")).items[0];
  for (const [layer, rules] of Object.entries(css)) {
    if (!layer.startsWith("@")) continue;
    for (const [key, value] of Object.entries(rules)) {
      if (typeof value !== "object") continue;
      const selector = selectors().astSync(key.replaceAll("/**/", ""));
      const slots = new Set();
      const classes = new Set();
      selector.walkAttributes(attr => {
        if (attr.attribute === "data-slot") slots.add(attr.value);
        if (attr.attribute === "class") classes.add(attr.value);
      });
      selector.walkClasses(node => classes.add(node.value));
      selector.walkTags(tag => {
        if (tag.value === "button") slots.add("button");
      });
      if (classes.has("group/button")) slots.add("button");
      for (const slot of slots) assert.ok(sources.has(slot), `Missing slot ${slot} in ${key}`);
      for (const name of classes) {
        // Scope markers and optional consumer styles are not stock dependencies.
        if (["fluent", "dark", "bg-none", "sr-only"].includes(name)) continue;
        assert.ok([...slots].some(slot => sources.get(slot).has(name)), `Missing class ${name} in ${key}`);
      }
    }
  }
}

function stockContract() {
  verifyCatalog();
  const manifest = JSON.parse(read("playground/src/demos/registry-install.json"));
  const copies = ["upstream", "audit-upstream"].flatMap(dir =>
    filesUnder("playground/src/demos/" + dir).map(file => [file, sha(read(file))]));
  return { manifest, copies: digest(copies) };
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

// Preserve the reviewed UI, upstream examples and reference page contracts.
export function inspectContracts() {
  return { ...stockContract(), pages: pageContract() };
}

export function checkContracts(actual, expected = readBaseline()) {
  assert.deepEqual(Object.keys(actual).sort(), Object.keys(expected).sort(), "Incomplete contract");
  for (const key of Object.keys(expected)) {
    assert.deepEqual(actual[key], expected[key], `Unexpected change in ${key}`);
  }
}
