import assert from "node:assert/strict";
import { copyFile, mkdtemp, rm, writeFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { join } from "node:path";
import { after, before, test } from "node:test";
import { pathToFileURL } from "node:url";
import { installTheme, workspace } from "./consumer-install.mjs";
import { compile } from "./fixtures/nova-fluent/measure.mjs";

const playground = join(workspace, "playground");
const require = createRequire(join(playground, "package.json"));
const { build } = require("vite");
const { chromium } = require("playwright");
let browser, css, html, client, teamsDarkTheme, webLightTheme;

before(async () => {
  const root = await mkdtemp(join(playground, ".consumer-"));
  try {
    for (const file of ["base.css", "nova.css", "fluent.css", "consumer.tsx"]) {
      await copyFile(join(import.meta.dirname, "fixtures/nova-fluent", file), join(root, file));
    }
    await installTheme(root, "fluent.css");
    const ui = join(playground, "src/components/ui");
    css = await compile(root, "fluent", [
      join(root, "consumer.tsx"), join(root, "src/components/fluent"),
      ...["button", "input", "input-group", "popover"].map(name => join(ui, name + ".tsx")),
    ]);
    const config = {
      root, configFile: false, publicDir: false, logLevel: "error",
      resolve: { alias: { "@": join(playground, "src") } },
    };
    await writeFile(join(root, "server.tsx"), `
      import { renderToString } from "react-dom/server";
      import { DocumentApp } from "./consumer";
      export const html = renderToString(<DocumentApp />);`);
    const server = await build({ ...config, build: { ssr: join(root, "server.tsx") } });
    const entry = server.output.find(chunk => chunk.isEntry);
    ({ html } = await import(pathToFileURL(join(root, "dist", entry.fileName))));
    // Load React through the production server first, before Fluent can cache a development JSX runtime.
    ({ teamsDarkTheme, webLightTheme } = require("@fluentui/react-components"));
    const input = join(root, "client.tsx");
    await writeFile(input, `
      import { createRoot, hydrateRoot } from "react-dom/client";
      import { DocumentApp, Sections } from "./consumer";
      const root = document.getElementById("root");
      if (root.hasChildNodes()) {
        hydrateRoot(root, <DocumentApp />, { onRecoverableError: error => console.error(error) });
      } else {
        createRoot(root).render(<Sections />);
      }`);
    const result = await build({ ...config, build: { write: false, rolldownOptions: { input, output: { format: "iife" } } } });
    client = result.output.find(chunk => chunk.isEntry).code;
  } finally {
    await rm(root, { recursive: true, force: true });
  }
  browser = await chromium.launch();
});
after(() => browser?.close());

async function setup(t, markup = "") {
  const page = await browser.newPage({ viewport: { width: 720, height: 640 }, reducedMotion: "reduce" });
  page.setDefaultTimeout(5000);
  const errors = [];
  page.on("pageerror", error => errors.push(error.message));
  page.on("console", event => { if (event.type() === "error") errors.push(event.text()); });
  t.after(async () => {
    await page.close();
    assert.deepEqual(errors, []);
  });
  await page.setContent(`<!doctype html><html dir="ltr" class="host"><style>${css}</style>
    <body><div id="root">${markup}</div></body></html>`);
  return page;
}

const brand = node => getComputedStyle(node).getPropertyValue("--primary").trim();
const background = node => getComputedStyle(node).backgroundColor;

async function checkContrast(locator) {
  const pair = await locator.evaluate(node => {
    const css = getComputedStyle(node);
    return [css.color, css.backgroundColor];
  });
  const [ink, paper] = pair.map(color => {
    assert.match(color, /^rgb\(\d+, \d+, \d+\)$/);
    const [r, g, b] = color.match(/\d+/g).map(value => {
      const c = Number(value) / 255;
      return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  });
  const ratio = (Math.max(ink, paper) + 0.05) / (Math.min(ink, paper) + 0.05);
  assert.ok(ratio >= 4.5, pair.join(" on ") + " contrast " + ratio);
}

test("Document hydrates the server controls in place and themes body portals", async t => {
  const page = await setup(t, html);
  const field = page.getByLabel("Name");
  const trigger = page.getByRole("button", { name: "Edit" });
  const button = await trigger.elementHandle();
  const input = await field.elementHandle();
  const before = await trigger.evaluate(background);
  assert.equal(await trigger.evaluate(brand), webLightTheme.colorBrandBackground);
  await checkContrast(trigger);
  await field.fill("Before hydration");
  await page.addScriptTag({ content: client });
  await page.locator("html.host.fluent").waitFor();
  assert.ok(await input.evaluate(node => node.isConnected && node.value === "Before hydration"));
  assert.ok(await button.evaluate(node => node.isConnected));
  assert.equal(await trigger.evaluate(background), before);
  await page.keyboard.press("Shift+Tab");
  await page.keyboard.press("Enter");
  const popup = page.locator("[data-slot=popover-content]");
  assert.equal(await popup.evaluate(brand), webLightTheme.colorBrandBackground);
  await checkContrast(popup);
  assert.ok(await popup.evaluate(node => !node.closest("#root")));
  await page.keyboard.press("Escape");
  await popup.waitFor({ state: "hidden" });
  await page.locator("button:focus-visible").waitFor();
  assert.ok(await button.evaluate(node => node === document.activeElement));
});

test("nested Teams portal keeps its RTL scope and field while the brand changes", async t => {
  const page = await setup(t);
  await page.addScriptTag({ content: client });
  const trigger = page.getByRole("button", { name: "Edit" });
  assert.equal(await trigger.evaluate(brand), teamsDarkTheme.colorBrandBackground);
  await checkContrast(trigger);
  await trigger.click();
  const popup = page.locator("[data-slot=popover-content]");
  assert.ok(await popup.evaluate(node => node.closest("[data-apvee-section].dark[dir=rtl]") !== null));
  assert.equal(await popup.evaluate(node => getComputedStyle(node).direction), "rtl");
  assert.equal(await popup.evaluate(brand), teamsDarkTheme.colorBrandBackground);
  await checkContrast(popup);
  const field = page.getByLabel("Note");
  await field.fill("Keep me");
  const input = await field.elementHandle();
  const change = page.getByRole("button", { name: "Switch brand" });
  await change.click();
  await page.mouse.move(700, 600);
  await page.waitForFunction(() =>
    getComputedStyle(document.querySelector("[data-slot=popover-content] button")).backgroundColor === "rgb(0, 102, 51)");
  await checkContrast(change);
  assert.equal(await popup.evaluate(brand), "#006633");
  assert.equal(await trigger.evaluate(brand), "#006633");
  assert.ok(await input.evaluate(node => node.isConnected && node.value === "Keep me"));
  assert.equal(await page.locator("#outer").evaluate(brand), webLightTheme.colorBrandBackground);
  assert.equal(await page.locator("html").getAttribute("class"), "host");
  assert.equal(await page.locator("html").getAttribute("dir"), "ltr");
});

test("keyboard focus on InputGroup survives zoom, reduced motion and forced colors", async t => {
  const page = await setup(t, html);
  await page.addScriptTag({ content: client });
  await page.locator("html.fluent").waitFor();
  const group = page.locator("[data-slot=input-group]");
  const trigger = page.getByRole("button", { name: "Edit" });
  const duration = node => getComputedStyle(node).transitionDuration;
  await page.emulateMedia({ reducedMotion: "no-preference" });
  assert.notEqual(await group.evaluate(duration), "0s");
  assert.notEqual(await trigger.evaluate(duration), "0s");
  await page.emulateMedia({ reducedMotion: "reduce" });
  assert.equal(await group.evaluate(duration), "0s");
  assert.equal(await trigger.evaluate(duration), "0s");
  const height = await group.evaluate(node => node.getBoundingClientRect().height);
  assert.equal(await group.evaluate(node => getComputedStyle(node).backgroundSize), "0% 2px");
  await page.evaluate(() => { document.documentElement.style.zoom = "200%"; });
  await page.keyboard.press("Tab");
  await page.keyboard.press("Tab");
  await page.locator("input[aria-label=Name]:focus-visible").waitFor();
  assert.ok(await group.evaluate((node, height) => {
    const rect = node.getBoundingClientRect();
    return rect.height === 2 * height && rect.left >= 0 && rect.right <= innerWidth && node.scrollWidth <= node.clientWidth;
  }, height));
  assert.equal(await group.evaluate(node => getComputedStyle(node).backgroundSize), "100% 2px");
  assert.match(await group.evaluate(node => getComputedStyle(node).backgroundImage), /^linear-gradient/);
  await page.emulateMedia({ forcedColors: "active" });
  assert.deepEqual(await group.evaluate(node => {
    const style = getComputedStyle(node);
    return [style.backgroundImage, style.outlineStyle, style.outlineWidth, style.outlineOffset];
  }), ["none", "solid", "2px", "2px"]);
});
