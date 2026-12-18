import assert from "node:assert/strict";
import { copyFile, writeFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { join, sep } from "node:path";

const playground = join(import.meta.dirname, "../playground");
const require = createRequire(join(playground, "package.json"));
const { build } = require("vite");
const tailwind = require("@tailwindcss/vite").default;
const { chromium } = require("playwright");

// Only the build tools come from the workspace. Each app owns its full runtime.
export async function checkArchiveBrowser(dir) {
  const input = join(dir, "app.tsx");
  await copyFile(join(import.meta.dirname, "fixtures/archive.tsx"), input);
  await copyFile(join(playground, "src/components/ui/popover.tsx"), join(dir, "popover.tsx"));
  await writeFile(join(dir, "index.css"), `@import "tailwindcss" source(none);
@import "@apvee/shadcn-ui-fluent/tailwind.css";
@source "./popover.tsx";`);
  const result = await build({
    root: dir, configFile: false, publicDir: false, logLevel: "error", plugins: [tailwind()],
    build: { write: false, cssCodeSplit: false, rolldownOptions: { input, output: { format: "iife" } } },
  });
  const js = result.output.find(chunk => chunk.isEntry);
  const css = result.output.find(chunk => chunk.fileName.endsWith(".css"));
  for (const id of Object.keys(js.modules)) {
    if (id.includes("/node_modules/")) assert.ok(id.startsWith(dir + sep), `External dependency: ${id}`);
  }
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage();
    page.setDefaultTimeout(5000);
    const errors = [];
    page.on("pageerror", error => errors.push(error.message));
    await page.route("**/*", route => route.abort());
    await page.setContent('<!doctype html><div id="app"></div>');
    await page.addStyleTag({ content: css.source });
    await page.addScriptTag({ content: js.code });
    const button = name => page.getByRole("button", { name, exact: true });
    assert.equal(await button("Open").evaluate(el => getComputedStyle(el).cursor), "pointer");
    await button("Open").click();
    const popup = page.locator("[data-apvee-section][data-base-ui-portal] [data-slot=popover-content]");
    const note = popup.getByRole("textbox", { name: "Note" });
    const schemes = () => page.evaluate(() => ["html", "[data-slot=popover-trigger]", "input"].map(
      selector => getComputedStyle(document.querySelector(selector)).colorScheme));
    assert.deepEqual(await schemes(), ["normal", "light", "light"]);
    await note.fill("Local edit");
    assert.equal(await popup.evaluate(el => getComputedStyle(el).backgroundColor), "rgb(255, 255, 255)");
    assert.equal(await button("Switch").evaluate(el => getComputedStyle(el).cursor), "pointer");
    await button("Switch").click();
    // The stock popup transitions its background after the theme class changes.
    await page.waitForFunction(el => getComputedStyle(el).backgroundColor === "rgb(41, 41, 41)", await popup.elementHandle());
    assert.deepEqual(await schemes(), ["normal", "dark", "dark"]);
    assert.equal(await note.inputValue(), "Local edit");
    await page.keyboard.press("Escape");
    await popup.waitFor({ state: "detached" });
    await button("Dispose").click();
    await page.locator("[data-apvee-section]").first().waitFor({ state: "detached" });
    assert.deepEqual(errors, []);
  } finally {
    await browser.close();
  }
}
