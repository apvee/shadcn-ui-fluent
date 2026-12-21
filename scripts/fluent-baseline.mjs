import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync, readdirSync } from "node:fs";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import { verifyCatalog } from "./fixtures/nova-fluent/catalog.mjs";
import selectors from "postcss-selector-parser";
import { generate, verify } from "../playground/scripts/reference/generate.mjs";

const root = new URL("../", import.meta.url);
const ts = createRequire(new URL("playground/package.json", root))("typescript");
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

// Collect literals only from the slot's own className, including the CVA
// definitions it calls and the rendered Button of a dialog close control.
function collectSlots(file, source) {
  const tree = ts.createSourceFile(file, source, ts.ScriptTarget.Latest);
  const slots = new Map();
  const variants = new Map();
  function record(slot, props) {
    const classes = slots.get(slot) ?? new Set();
    slots.set(slot, classes);
    function collect(node) {
      if (ts.isStringLiteral(node)) {
        for (const token of node.text.split(/\s+/)) classes.add(token);
      }
      if (ts.isCallExpression(node) && variants.has(node.expression.text)) {
        collect(variants.get(node.expression.text));
      }
      ts.forEachChild(node, collect);
    }
    for (const prop of props) {
      if (["className", "render"].includes(prop.name?.text) && prop.initializer) collect(prop.initializer);
    }
  }
  function visit(node) {
    if (ts.isVariableDeclaration(node) && node.initializer?.expression?.text === "cva") {
      variants.set(node.name.text, node.initializer);
    }
    if (ts.isJsxOpeningElement(node) || ts.isJsxSelfClosingElement(node)) {
      const props = node.attributes.properties;
      const slot = props.find(prop => prop.name?.text === "data-slot")?.initializer?.text;
      if (slot) record(slot, props);
      if (node.tagName.getText(tree) === "SliderPrimitive.Control") record("slider-control", props);
    }
    if (ts.isCallExpression(node) && node.expression.text === "useRender") {
      const props = node.arguments[0].properties;
      const state = props.find(prop => prop.name?.text === "state")?.initializer;
      const slot = state?.properties.find(prop => prop.name?.text === "slot")?.initializer?.text;
      const merged = props.find(prop => prop.name?.text === "props")?.initializer;
      if (slot) record(slot, merged?.arguments?.[0]?.properties ?? []);
    }
    ts.forEachChild(node, visit);
  }
  visit(tree);
  return slots;
}

// Most selectors require a class on every listed slot. Some include
// ancestors, or cover controls with different Nova defaults.
const textFields = ["input", "textarea", "questionnaire-input"];
const focusFields = [...textFields, "select-trigger", "native-select"];
const menus = ["dropdown-menu", "context-menu", "menubar"];
const menuItems = menus.flatMap(menu => [menu + "-item", menu + "-radio-item", menu + "-checkbox-item"]);
const choices = ["checkbox", "radio-group-item", "switch"];
const owners = {
  "rounded-full": ["carousel-next", "carousel-previous"],
  "bg-primary": ["button", "badge"],
  "bg-white": ["slider-thumb"],
  "border-border": ["button"],
  "border-transparent": ["tabs-trigger", "button", "switch"],
  "text-muted-foreground": ["alert-description"],
  "in-[a,button]:cursor-pointer": ["trace-line"],
  "cursor-default": [...menuItems.filter(item => item !== "menubar-item"), "dropdown-menu-sub-trigger",
    "context-menu-sub-trigger", "select-item", "command-item", "combobox-item"],
  "data-disabled:opacity-50": [...menuItems, "combobox-item", "select-item", "switch", "slider-control"],
  "data-[disabled=true]:opacity-50": ["command-item"],
  "data-[variant=destructive]:focus:bg-destructive/10": menus.map(menu => menu + "-item"),
  "aria-disabled:opacity-50": ["tabs-trigger", "accordion-trigger"],
  "group-data-horizontal/tabs:after:inset-x-0": ["tabs-trigger"],
  "group-data-vertical/tabs:after:inset-y-0": ["tabs-trigger"],
  "hover:bg-muted": ["button", "toggle", "message-scroller-button", "menubar-trigger", "navigation-menu-trigger", "navigation-menu-link"],
  "aria-expanded:bg-muted": ["button", "menubar-trigger"],
  "bg-secondary": ["button"],
  "px-1.5": ["tabs-trigger"],

  "p-2": ["sidebar-header", "sidebar-footer", "sidebar-group", "table-cell"],
  "px-2": ["table-head"],
  "h-5": ["badge"],
  "h-6": ["button"],
  "h-7": ["button"],
  "h-8": ["button"],
  "h-9": ["button"],
  "whitespace-nowrap": ["button", "badge"],
  "leading-none": ["label"],
  "leading-snug": ["field-label"],
  "leading-normal": ["field-description"],
  "group/button": ["button"],
  "dark:hover:bg-muted/50": ["button"],
  absolute: ["dialog-close", "sheet-close", "alert-action"],
  grid: ["alert", "alert-dialog-content"],
  "has-data-[slot=alert-action]:pr-18": ["alert"],
  "hover:bg-muted/50": ["table-row"],
  "border-b": ["table-row"],
  "px-2.5": ["input", "alert"],
  "bg-transparent": [...focusFields, "combobox-chips", "toggle"],
  "transition-colors": ["input", "textarea", "input-group", "select-trigger", "native-select", "combobox-chips"],
  "focus-visible:border-ring": focusFields,
  "focus-visible:ring-3": [...focusFields, ...choices, "button", "accordion-trigger"],
  "focus-visible:ring-[3px]": ["tabs-trigger", "toggle"],
  "focus-visible:ring-ring/50": [...focusFields, "button", "toggle", "accordion-trigger", "tabs-trigger"],
  "aria-invalid:border-destructive": [...focusFields, "input-otp-slot"],
  "aria-invalid:ring-3": [...focusFields, ...choices, "button"],
  "aria-invalid:ring-destructive/20": [...focusFields, "button"],
  "dark:aria-invalid:border-destructive/50": focusFields,
  "disabled:bg-input/50": textFields,
  "dark:disabled:bg-input/80": textFields,
  "disabled:opacity-50": [...textFields, "checkbox", "radio-group-item", "select-trigger", "button", "toggle", "tabs-trigger"],
};

// Keep failures actionable even after a deliberate update of the pinned hashes.
export function checkHooks(replacements = {}) {
  const modules = new Map();
  for (const file of filesUnder("playground/src/components/ui")) {
    const name = file.split("/").at(-1).slice(0, -4);
    modules.set(name, collectSlots(file, replacements[name] ?? read(file)));
  }
  // Resolve the most specific module first, e.g. input-group before input.
  const names = [...modules.keys()].sort((a, b) => b.length - a.length);
  const source = slot => modules.get(names.find(name => slot === name || slot.startsWith(name + "-")))?.get(slot);

  const { css } = JSON.parse(read("registry.json")).items[0];
  for (const [layer, rules] of Object.entries(css)) {
    if (!layer.startsWith("@") || layer === "@utility fluent-typography") continue;
    for (const [key, value] of Object.entries(rules)) {
      if (typeof value !== "object") continue;
      const selector = selectors().astSync(key.replaceAll("/**/", ""));
      const slots = new Set();
      const classes = new Set();
      selector.walkAttributes(attr => {
        if (attr.attribute === "data-slot" && attr.operator === "=") slots.add(attr.value);
        if (attr.attribute === "data-slot" && attr.operator === "^=") {
          for (const suffix of ["item", "radio-item", "checkbox-item", "sub-trigger"]) slots.add(attr.value + suffix);
        }
        if (attr.attribute === "class" && attr.operator === "~=") classes.add(attr.value);
      });
      selector.walkClasses(node => classes.add(node.value));
      if (layer === "@utility border-input") classes.add("border-input");
      if (layer === "@utility p-2") classes.add("p-2");
      selector.walkTags(tag => {
        if (tag.value === "button" && !slots.has("input-group-addon")) slots.add("button");
        if (tag.value === "tr") slots.add("table-row");
        if (tag.value === "input" && slots.has("input-group") && classes.has("px-2.5")) slots.add("input");
      });
      // Carousel arrows render Button and ToggleGroupItem calls toggleVariants.
      if (classes.has("group/button") || slots.has("carousel-next") && classes.has("border-border")) slots.add("button");
      if (slots.has("slider") && classes.has("data-disabled:opacity-50")) slots.add("slider-control");
      if (classes.has("border-input") && slots.has("toggle")) {
        assert.ok(source("toggle").has("border-input"), "Missing class border-input on toggle");
        classes.delete("border-input");
      }
      for (const slot of slots) assert.ok(source(slot), `Missing slot ${slot} in ${key}`);
      for (const name of classes) {
        // Scope markers and optional consumer styles are not stock dependencies.
        if (name.startsWith("fluent-") || ["fluent", "dark", "bg-none", "sr-only"].includes(name)) continue;
        const targets = owners[name]?.filter(slot => slots.has(slot)) ?? [...slots];
        assert.ok(targets.length, `No stock slot for ${name} in ${key}`);
        for (const slot of targets) {
          assert.ok(source(slot).has(name), `Missing class ${name} on ${slot} in ${key}`);
        }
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
