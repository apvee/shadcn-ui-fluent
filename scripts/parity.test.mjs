import assert from "node:assert/strict";
import { mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { join, resolve } from "node:path";
import { before, test } from "node:test";
import { componentNames } from "../playground/src/demos/catalog.ts";
import { verifyCatalog } from "./fixtures/nova-fluent/catalog.mjs";
import { compile, prepare } from "./fixtures/nova-fluent/measure.mjs";
import { difference } from "./fixtures/nova-fluent/visual.mjs";

const require = createRequire(resolve("playground/package.json"));
const { chromium } = require("playwright");
const { preview } = require("vite");
const { cn } = require("cn");
const output = resolve("dist/validation/catalog");
const examples = "main [data-slot=example]:not([data-fluent-example]) [data-slot=example-content]:not([data-page-loading] *)";

const css = {};
before(async () => {
  const root = await mkdtemp(resolve("playground/.nova-"));
  try {
    await prepare(root);
    for (const kind of ["nova", "main", "fluent"]) {
      css[kind] = await compile(root, kind, ["playground/src", "theme/src"]);
    }
  } finally {
    await rm(root, { recursive: true, force: true });
  }
  const font = await readFile("playground/node_modules/@fontsource-variable/geist/files/geist-latin-wght-normal.woff2", "base64");
  css.layout = await readFile("playground/src/catalog/layout.css", "utf8") + `
    @font-face { font-family: "Geist Variable"; font-weight: 100 900; src: url(data:font/woff2;base64,${font}); }
    *, *::before, *::after { animation: none !important; transition: none !important; caret-color: transparent !important; }
  `;
});

test("isolated documents and shadow roots require local CSS and a local scope", async t => {
  // Use only the server-rendered theme sheet so the probe has no provider DOM.
  const { createElement } = require("react");
  const { renderToString } = require("react-dom/server");
  const { FluentProvider, webLightTheme } = require("@fluentui/react-components");
  const html = renderToString(createElement(FluentProvider, { theme: webLightTheme }), { identifierPrefix: "light-" });
  const [, themeClass, themeCss] = html.match(/<style id="([^"]+)"[^>]*>([^<]+)<\/style>/);
  const browser = await chromium.launch();
  t.after(() => browser.close());
  const page = await browser.newPage();
  const results = await page.evaluate(({ css, name }) => {
    document.head.appendChild(document.createElement("style")).textContent = css;

    const host = document.body.appendChild(document.createElement("div"));
    const frame = document.body.appendChild(document.createElement("iframe"));
    const sample = '<span class="bg-primary text-primary-foreground">Review</span>';
    const reference = document.body.appendChild(document.createElement("div"));
    reference.className = "fluent " + name;
    reference.innerHTML = sample;
    function measure(node) {
      const style = node.ownerDocument.defaultView.getComputedStyle(node);
      return [style.backgroundColor, style.color, style.getPropertyValue("--primary").trim()];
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
  }, { css: themeCss + css.fluent, name: themeClass });
  for (const { bare, inactive, active, reference } of results) {
    assert.equal(bare[0], "rgba(0, 0, 0, 0)");
    assert.notEqual(inactive[0], active[0]);
    assert.notEqual(active[0], bare[0]);
    assert.equal(active[2], "#0f6cbd");
    assert.deepEqual(active, reference);
  }
});

// Replace the build's stylesheet only. All three samples share the mounted example,
// including its provider, open portals, focus, form state and scroll position.
async function install(page) {
  await page.evaluate(async css => {
    document.querySelector("link[rel=stylesheet]").remove();
    const sheets = {};
    for (const [kind, text] of Object.entries(css)) {
      const style = document.head.appendChild(document.createElement("style"));
      style.textContent = text;
      sheets[kind] = style.sheet;
    }
    window.showTheme = kind => {
      for (const name of ["main", "nova", "fluent"]) sheets[name].disabled = name !== kind;
      // v0.9.0 sets the skin on the catalog too. Its nested .dark otherwise resets Nova variables.
      for (const root of document.querySelectorAll("html, .playground")) {
        if (kind === "main") root.dataset.skin = "fluent";
        else delete root.dataset.skin;
      }
    };
    window.showTheme("fluent");
    await document.fonts.ready;
  }, css);
}

async function sample(target) {
  return target.evaluate(el => {
    const row = { slot: el.dataset.slot || el.localName };
    for (const kind of ["main", "fluent"]) {
      window.showTheme(kind);
      const style = getComputedStyle(el);
      row[kind] = Object.fromEntries(["color", "backgroundColor", "borderBottomColor", "borderRadius",
        "outline", "boxShadow", "opacity", "fontSize", "lineHeight", "height", "width"].map(key => [key, style[key]]));
    }
    return row;
  });
}

async function override(target) {
  const original = await target.getAttribute("class") || "";
  // Nova's Command already forces rounded-xl! in both themes. Probe opacity there.
  const importantRadius = original.includes("rounded-xl!");
  const className = importantRadius ? "opacity-60" : "rounded-full";
  const values = await target.evaluate((el, { classes, property }) => {
    const previous = el.getAttribute("class");
    el.setAttribute("class", classes);
    const result = {};
    for (const kind of ["nova", "fluent"]) {
      window.showTheme(kind);
      result[kind] = getComputedStyle(el)[property];
    }
    if (previous === null) el.removeAttribute("class");
    else el.setAttribute("class", previous);
    return result;
  }, { classes: cn(original, className), property: importantRadius ? "opacity" : "borderRadius" });
  if (importantRadius) assert.equal(values.nova, "0.6");
  else assert.ok(parseFloat(values.nova) > 1000, "Nova must apply the pill radius");
  assert.equal(values.fluent, values.nova);
  return { className, ...values };
}

async function compare(page, region, id) {
  const clip = await region.evaluate(el => {
    const box = el.getBoundingClientRect();
    const x = Math.max(0, Math.floor(box.left) - 12);
    const y = Math.max(0, Math.floor(box.top) - 12);
    return { x, y, width: Math.min(innerWidth - x, Math.ceil(box.width) + 24),
      height: Math.min(innerHeight - y, Math.ceil(box.height) + 24) };
  });
  const images = {};
  for (const kind of ["main", "fluent"]) {
    await page.evaluate(kind => window.showTheme(kind), kind);
    images[kind] = await page.screenshot({ clip, path: join(output, id + "-" + kind + ".png") });
  }
  const diff = await difference(page, images.main, images.fluent);
  assert.equal(diff.pixels, clip.width * clip.height);
  return { id, ...diff, percent: 100 * diff.overThreshold / diff.pixels };
}

const triggers = {
  accordion: "accordion-trigger", "alert-dialog": "alert-dialog-trigger", attachment: "attachment-action",
  breadcrumb: "breadcrumb-link", button: "button", "button-group": "button", calendar: "button",
  carousel: "carousel-next", checkbox: "checkbox", collapsible: "collapsible-trigger", combobox: "input-group-control",
  command: "command-input", "context-menu": "context-menu-trigger", "data-table": "checkbox",
  "date-picker": "popover-trigger", dialog: "dialog-trigger", direction: "input-group-control",
  drawer: "drawer-trigger", "dropdown-menu": "dropdown-menu-trigger", field: "input", form: "input",
  "hover-card": "hover-card-trigger", input: "input", "input-group": "input-group-control", "input-otp": "input-otp",
  label: "checkbox", menubar: "menubar-trigger", "message-scroller": "input-group-control",
  "native-select": "native-select", "navigation-menu": "navigation-menu-trigger", pagination: "pagination-link",
  popover: "popover-trigger", questionnaire: "questionnaire-choice", "radio-group": "radio-group-item",
  resizable: "resizable-handle", select: "select-trigger", sheet: "sheet-trigger", sidebar: "sidebar-input",
  slider: "slider-thumb", sonner: "button", switch: "switch", tabs: "tabs-trigger", textarea: "textarea",
  toast: "button", toggle: "toggle", "toggle-group": "toggle-group-item", tooltip: "tooltip-trigger",
  trace: "trace-collapsible-trigger",
};
const opens = ["accordion", "alert-dialog", "collapsible", "combobox", "context-menu", "date-picker", "dialog",
  "drawer", "dropdown-menu", "hover-card", "menubar", "navigation-menu", "popover", "select", "sheet",
  "sonner", "toast", "tooltip", "trace"];
const selected = ["calendar", "checkbox", "questionnaire", "data-table", "label", "radio-group", "switch", "tabs", "toggle", "toggle-group"];

async function inspect(page, name, mode, demo) {
  const sidebar = name === "sidebar";
  await page.mouse.move(0, 0);
  await page.goto(demo);
  const scope = { trace: "#example-rows", typography: "#example-demo", slider: "#example-range", direction: "#example-rtl" }[name];
  const pane = page.locator(sidebar ? "[data-slot=sidebar-inner]" : scope ? scope + " [data-slot=example-content]" : examples).first();
  await pane.waitFor();
  await install(page);
  assert.equal(await page.locator("html.fluent.dark").count(), Number(mode === "dark"));
  assert.ok(await pane.evaluate(el => {
    const styles = getComputedStyle(el);
    const background = styles.getPropertyValue("--colorNeutralBackground1").trim();
    return background && ["main", "fluent"].every(kind => {
      window.showTheme(kind);
      return styles.getPropertyValue("--background").trim() === background;
    });
  }), name + " must inherit the Microsoft palette in both renders");
  const selector = triggers[name] ? `[data-slot=${triggers[name]}]` : null;
  const control = name === "drawer" ? pane.getByRole("button", { name: "Header and Footer", exact: true })
    : pane.locator(selector || `[data-slot="${name}"]`).nth(["toggle", "tabs"].includes(name) ? 1 : 0);
  const slot = pane.locator(`[data-slot="${name}"]`).first();
  const surface = await slot.count() ? slot : selector ? control : pane.locator("[data-slot], h1").first();
  const anchor = await pane.evaluate(el => {
    el.scrollIntoView({ block: el.offsetHeight > 550 ? "start" : "center" });
    return el.parentElement.id;
  });
  await pane.evaluate(async el => {
    await Promise.all([...el.querySelectorAll("img")].map(image => image.decode()));
  });
  const id = name + "-" + mode;
  const states = { rest: await sample(surface) };
  const images = [await compare(page, pane, id)];
  const result = { anchor, states, images, override: await override(surface) };
  if (!selector) return result;
  for (const [key, match] of [["disabled", ":is(:disabled,[data-disabled],[aria-disabled=true])"], ["invalid", "[aria-invalid=true]"]]) {
    const target = page.locator(examples + " " + selector + match + ":visible").first();
    if (await target.count()) {
      states[key] = await sample(target);
      if (key === "invalid" && ["field", "input-group"].includes(name)) {
        assert.equal(states.invalid.fluent.color, states.invalid.main.color, "Invalid values need readable text");
      }
      if (key === "disabled" && ["input-group", "combobox"].includes(name)) {
        assert.equal(states.disabled.fluent.opacity, "1", "Do not dim the disabled ink twice");
        const frame = target.locator("..");
        assert.equal((await sample(frame)).fluent.opacity, "1", "Disabled frame opacity");
      }
    }
  }

  const tabStop = {
    calendar: "button[data-day][tabindex='0']", tabs: "[role=tab][tabindex='0']",
    "radio-group": "[role=radio][aria-checked=true]", slider: "input[type=range]",
    questionnaire: "[data-slot=questionnaire-choice-input]",
  }[name];
  const focus = tabStop ? pane.locator(tabStop).first() : control;
  if (await focus.count() && await focus.evaluate(el => el.tabIndex === 0)) {
    await focus.evaluate(el => {
      const start = document.createElement("button");
      start.style.position = "fixed";
      el.before(start);
      start.focus({ preventScroll: true });
      start.addEventListener("blur", () => start.remove());
    });
    await page.keyboard.press("Tab");
    assert.ok(await focus.evaluate(el => el.matches(":focus-visible")), name + " keyboard focus");
    states.focus = await sample(focus);
    if (name === "menubar") {
      assert.notEqual(states.focus.fluent.backgroundColor, "rgba(0, 0, 0, 0)");
      assert.notEqual(states.focus.fluent.boxShadow, "none");
    }
    if (name === "command") {
      assert.equal(await focus.evaluate(el => getComputedStyle(el.closest("[data-slot=input-group]")).backgroundSize), "100% 2px");
    }
  }
  await control.hover();
  states.hover = await sample(control);
  if (!["hover-card", "tooltip", "navigation-menu", "context-menu"].includes(name)) {
    await page.mouse.down();
    try {
      states.press = await sample(control);
    } finally {
      await page.mouse.up();
    }
  }
  if (name === "context-menu") await control.click({ button: "right" });
  if (name === "combobox") await page.keyboard.press("ArrowDown");
  if (name === "native-select") {
    await control.selectOption("apple");
    assert.equal(await control.evaluate(el => el.value), "apple");
    states.selected = await sample(control);
  }
  if (name === "form") {
    await pane.locator("button[type=submit]").click();
    states.invalid = await sample(pane.locator("input:invalid"));
  }
  if (opens.includes(name)) {
    const contents = { "date-picker": "popover-content", trace: "trace-collapsible-content", toast: "toast" };
    const popup = page.locator(name === "sonner" ? "[data-sonner-toast]" : `[data-slot=${contents[name] || name + "-content"}]:visible`).first();
    await popup.waitFor();
    states.open = await sample(popup);
    if (name === "tooltip") {
      // v0.9 used an inverted tooltip. Check the new default's exact colors,
      // then compare the same appearance on both versions for visual parity.
      assert.equal(states.open.fluent.backgroundColor, states.open.main.color);
      assert.equal(states.open.fluent.color, states.open.main.backgroundColor);
      result.defaultAppearance = await compare(page, popup, id + "-open");
      await popup.evaluate(el => el.classList.add("fluent-tooltip-inverted"));
      states.inverted = await sample(popup);
      images.push(await compare(page, popup, id + "-inverted"));
    } else {
      images.push(await compare(page, popup, id + "-open"));
    }
  }
  if (name === "select" || name === "combobox") {
    const item = page.locator(`[data-slot=${name}-item]:visible`).nth(1);
    const value = await item.innerText();
    await item.click();
    assert.equal(await control.evaluate(el => el.querySelector("[data-slot=select-value]")?.innerText ?? el.value), value);
    states.selected = await sample(control);
  }
  if (selected.includes(name)) {
    const choice = pane.locator(name === "calendar" ? "button[data-selected-single=true]" : "[aria-checked=true], [aria-selected=true], [aria-pressed=true], [data-slot=questionnaire-choice][data-checked]").first();
    await choice.waitFor();
    states.selected = await sample(choice);
    if (name === "calendar") {
      assert.equal(states.selected.fluent.backgroundColor, states.selected.main.backgroundColor, "Selected day under the pointer");
      assert.equal(states.selected.fluent.color, states.selected.main.color);
    }
    images.push(await compare(page, pane, id + "-selected"));
  }
  return result;
}

test("catalog examples preserve the Fluent rendering of main in light and dark", async t => {
  const installed = verifyCatalog();
  const base = (await readFile("playground/dist/index.html", "utf8")).match(/src="(.*?)assets\//)[1];
  const server = await preview({ root: resolve("playground"), configFile: false, base, preview: { host: "127.0.0.1", port: 0 } });
  t.after(() => server.close());
  const browser = await chromium.launch({ args: ["--disable-partial-raster", "--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1"] });
  t.after(() => browser.close());
  await mkdir(output, { recursive: true });
  const rows = componentNames.map(name => ({
    name, path: installed.includes(name) ? "src/components/ui/" + name + ".tsx" : null,
    installation: installed.includes(name) ? "manifest hash verified" : "composition",
    demo: name === "sidebar" ? "?sidebar-preview=standard" : "?component=" + name,
  }));
  const errors = [];
  await Promise.all(["light", "dark"].map(async mode => {
    const page = await browser.newPage({ viewport: { width: 820, height: 900 }, colorScheme: mode, timezoneId: "UTC", reducedMotion: "reduce" });
    page.setDefaultTimeout(6000);
    page.on("pageerror", error => errors.push(error.message));
    const avatar = await readFile("playground/dist/avatars/shadcn.jpg");
    await page.route(/^https:\/\/(github\.com|avatar\.vercel\.sh|images\.unsplash\.com)\//, route =>
      route.fulfill({ contentType: "image/jpeg", body: avatar }));
    await page.clock.setFixedTime("2026-12-09T12:00:00Z");
    await page.addInitScript(mode => localStorage.setItem("shadcn-ui-fluent-mode", mode), mode);
    for (const row of rows) {
      try {
        row[mode] = await inspect(page, row.name, mode, server.resolvedUrls.local[0] + row.demo);
        console.log(row.name, mode, row[mode].images.map(image => image.percent.toFixed(2)).join(" "));
      } catch (error) {
        console.log(row.name, mode, error.message.slice(0, 250));
        errors.push(row.name + " " + mode + " " + error.stack);
      }
    }
  }));
  await writeFile(join(output, "catalog.json"), JSON.stringify(rows, null, 2));
  const pairs = rows.flatMap(row => ["light", "dark"].flatMap(mode => row[mode]?.images ?? []));
  pairs.sort((a, b) => b.percent - a.percent);
  await writeFile(join(output, "index.html"), `<!doctype html><meta charset="utf-8">
    <title>Base Nova catalog · RGB difference above 12</title>
    <style>body{font:16px system-ui} img{max-width:49%;vertical-align:top} h2{font-size:1rem}</style>
    <h1>v0.9.0 (left) and Nova Fluent (right)</h1>
    ${pairs.map(({ id, percent }) => `<h2>${id} · ${percent.toFixed(3)}%</h2>
      <img alt="v0.9.0" src="${id}-main.png"> <img alt="Nova Fluent" src="${id}-fluent.png">`).join("\n")}`);
  assert.deepEqual(errors, []);
  assert.equal(rows.length, 68);
  // A missing theme used to repaint virtually the entire dark canvas. Small
  // differences require review of the paired images and computed state values.
  assert.ok(pairs[0].percent < 50, "Most pixels differ in " + pairs[0].id);
});
