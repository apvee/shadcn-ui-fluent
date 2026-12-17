import assert from "node:assert/strict";
import { mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { test } from "node:test";
import { readBaseline } from "./fluent-baseline.mjs";

const { chromium } = createRequire(new URL("../playground/package.json", import.meta.url))("playwright");
const assets = new URL("../playground/dist/assets/", import.meta.url);
const evidence = new URL("../dist/validation/", import.meta.url);
const expected = JSON.parse(readFileSync(new URL("./fixtures/computed.json", import.meta.url)));
const properties = ["color", "backgroundColor", "borderTopColor", "borderBottomWidth", "borderRadius",
  "boxShadow", "fontFamily", "fontSize", "lineHeight", "fontWeight", "height", "outlineWidth", "outlineColor"];

// Mirror the actual forwarding paths. The Playground separately exercises React events.
function fixture(state) {
  const cases = [
    ...Object.keys(readBaseline().typography).flatMap(name => ["", "font-semibold", "text-sm"].map(extra =>
      `<span class="${name} ${extra}">Caption</span>`)),
    ...["info", "success", "warning", "error"].flatMap(intent => ["", "text-destructive"].map(extra =>
      `<div data-slot="alert" class="border fluent-intent-${intent} ${extra}"><svg></svg>Alert</div>`)),
    ...["filled-alternative", "outline", "subtle"].flatMap(card => ["", "checked", "checked disabled"].map(attrs =>
      `<div data-slot="card" class="relative fluent-card-${card}"><input type="checkbox" data-card-selection ${attrs}>Card</div>`)),
    ...["underline", "filled-lighter", "filled-darker"].flatMap(field => ["", 'aria-invalid="true"', "disabled"].map(attrs =>
      `<input data-slot="input" class="fluent-field-${field}" ${attrs}>
       <textarea data-slot="textarea" class="fluent-field-${field}" ${attrs}></textarea>
       <div data-slot="input-group" class="fluent-field-${field}"><input role="combobox" data-slot="input-group-control" ${attrs}></div>
       <div data-slot="native-select-wrapper" class="fluent-field-${field}"><select data-slot="native-select" ${attrs}><option>A</option></select></div>`)),
    ...["", "fluent-table-card"].flatMap(surface => ["", "fluent-table-small", "fluent-table-extra-small"].map(size =>
      `<div data-slot="table-container"><table data-slot="table" class="${surface} ${size}"><tbody><tr data-slot="table-row"><td data-slot="table-cell">Cell</td></tr></tbody></table></div>`)),
  ];
  const scope = state === "off" ? "" : state === "dark" ? "fluent dark" : "fluent";
  const boundary = state === "provider" ? 'data-token-boundary style="--colorStatusWarningBackground1:#afdeca;--fontSizeBase200:19px"' : "";
  return `<main class="${scope}"><article ${boundary}>${cases.join("")}</article></main>`;
}

async function sample(page, css, state, forcedColors) {
  await page.emulateMedia({ forcedColors });
  await page.setContent(`<!doctype html><style>${css}*{transition:none!important}</style>${fixture(state)}`);
  return page.evaluate(keys => {
    const rows = {};
    function add(el, pseudo = "") {
      const style = getComputedStyle(el, pseudo || null);
      const key = Object.keys(rows).length + "/" + (el.dataset.slot ?? el.localName) + pseudo;
      rows[key] = keys.map(name => style[name]);
    }
    for (const el of document.querySelectorAll("[data-slot], svg, span")) add(el);
    for (const card of document.querySelectorAll('[data-slot="card"]')) add(card, "::after");
    return rows;
  }, properties);
}

test("production CSS preserves the 1,304 reviewed stock and typography rows", async t => {
  const files = readdirSync(assets).filter(name => /^playground-.*\.css$/.test(name));
  assert.equal(files.length, 1, "Build the Playground before checking computed styles");
  const css = readFileSync(new URL(files[0], assets), "utf8");
  const browser = await chromium.launch();
  t.after(() => browser.close());
  const page = await browser.newPage();
  const differences = [];
  assert.deepEqual(properties, expected.properties);
  mkdirSync(evidence, { recursive: true });
  for (const forced of ["none", "active"]) {
    for (const state of ["light", "dark", "provider", "off"]) {
      const id = state + "-" + forced;
      const rows = await sample(page, css, state, forced);
      writeFileSync(new URL(id + ".json", evidence), JSON.stringify({ properties, rows }));
      const references = expected.cases[id];
      assert.equal(Object.keys(rows).length, 163);
      assert.equal(references.length, 163);
      for (const [index, [key, values]] of Object.entries(rows).entries()) {
        const original = expected.styles[references[index]];
        assert.equal(key, expected.keys[index]);
        for (const [i, property] of properties.entries()) {
          if (values[i] !== original[i]) differences.push({ id, key, property, expected: original[i], actual: values[i] });
        }
      }
    }
  }
  writeFileSync(new URL("changes.json", evidence), JSON.stringify(differences, null, 2));
  assert.equal(differences.length, 0, JSON.stringify(differences.slice(0, 5)));
});
