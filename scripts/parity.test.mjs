import { light, dark } from "./consumer-themes.mjs";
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
  const scope = state === "off" ? "" : state === "dark" ? `fluent dark ${dark.name}` : `fluent ${light.name}`;
  const boundary = state === "provider" ? 'data-token-boundary style="--colorStatusWarningBackground1:#afdeca;--fontSizeBase200:19px"' : "";
  return `<main class="${scope}"><article ${boundary}>${cases.join("")}</article></main>`;
}

async function sample(page, css, state, forcedColors) {
  await page.emulateMedia({ forcedColors });
  await page.setContent(`<!doctype html><style>${light.css}${dark.css}${css}*{transition:none!important}</style>${fixture(state)}`);
  return page.evaluate(keys => {
    const rows = {};
    function add(el, pseudo = "") {
      const style = getComputedStyle(el, pseudo || null);
      const key = Object.keys(rows).length + "/" + (el.dataset.slot ?? el.localName) + pseudo;
      rows[key] = keys.map(name => style[name]);
    }
    for (const el of document.querySelectorAll("[data-slot], svg, span")) add(el);
    for (const card of document.querySelectorAll('[data-slot="card"]')) add(card, "::after");
    // At line-height: normal, native select metrics depend on the platform font.
    // Compare the slot to an unthemed control in the same browser and keep both readings.
    const control = document.createElement("select");
    control.innerHTML = "<option>A</option>";
    document.body.append(control);
    return { rows, nativeHeight: getComputedStyle(control).height };
  }, properties);
}

function productionCSS() {
  const files = readdirSync(assets).filter(name => /^playground-.*\.css$/.test(name));
  assert.equal(files.length, 1, "Build the Playground before checking computed styles");
  return readFileSync(new URL(files[0], assets), "utf8");
}

test("isolated documents and shadow roots require local CSS and a local scope", async t => {
  const browser = await chromium.launch();
  t.after(() => browser.close());
  const page = await browser.newPage();
  const results = await page.evaluate(({ css, name }) => {
    document.head.appendChild(document.createElement("style")).textContent = css;
    document.body.className = "fluent " + name;
    const host = document.body.appendChild(document.createElement("div"));
    const frame = document.body.appendChild(document.createElement("iframe"));
    const sample = '<span class="fluent-status-warning fluent-type-caption-1">Review</span>';
    const reference = document.body.appendChild(document.createElement("div"));
    reference.innerHTML = sample;
    function measure(node) {
      const style = node.ownerDocument.defaultView.getComputedStyle(node);
      return [style.backgroundColor, style.color, style.fontSize];
    }
    return [host.attachShadow({ mode: "open" }), frame.contentDocument.body].map(tree => {
      const scope = tree.appendChild(document.createElement("section"));
      scope.className = "fluent " + name;
      scope.innerHTML = sample;
      const bare = measure(scope.firstChild);
      scope.className = "";
      tree.appendChild(document.createElement("style")).textContent = css;
      const inactive = measure(scope.firstChild);
      scope.className = "fluent " + name;
      return { bare, inactive, active: measure(scope.firstChild), reference: measure(reference.firstChild) };
    });
  }, { css: light.css + productionCSS(), name: light.name });
  for (const { bare, inactive, active, reference } of results) {
    assert.equal(bare[0], "rgba(0, 0, 0, 0)");
    assert.equal(inactive[0], bare[0]);
    assert.notEqual(active[0], bare[0]);
    assert.equal(active[2], "12px");
    assert.deepEqual(active, reference);
  }
});

test("production CSS preserves the 1,304 reviewed stock and typography rows", async t => {
  const css = productionCSS();
  const browser = await chromium.launch();
  t.after(() => browser.close());
  const page = await browser.newPage();
  const differences = [];
  assert.deepEqual(properties, expected.properties);
  mkdirSync(evidence, { recursive: true });
  for (const forced of ["none", "active"]) {
    for (const state of ["light", "dark", "provider", "off"]) {
      const id = state + "-" + forced;
      const { rows, nativeHeight } = await sample(page, css, state, forced);
      writeFileSync(new URL(id + ".json", evidence), JSON.stringify({ properties, nativeHeight, rows }));
      const references = expected.cases[id];
      assert.equal(Object.keys(rows).length, 163);
      assert.equal(references.length, 163);
      for (const [index, [key, values]] of Object.entries(rows).entries()) {
        const original = expected.styles[references[index]];
        assert.equal(key, expected.keys[index]);
        for (const [i, property] of properties.entries()) {
          const native = key.endsWith("/native-select") && property === "height";
          if (native) assert.equal(original[i], "20px", "Reviewed native control on the reference platform");
          const reference = native ? nativeHeight : original[i];
          if (values[i] !== reference) differences.push({ id, key, property, expected: reference, actual: values[i] });
        }
      }
    }
  }
  writeFileSync(new URL("changes.json", evidence), JSON.stringify(differences, null, 2));
  assert.equal(differences.length, 0, JSON.stringify(differences.slice(0, 5)));
});
