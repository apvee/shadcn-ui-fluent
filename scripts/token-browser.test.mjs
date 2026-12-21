import assert from "node:assert/strict";
import { copyFile, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { join } from "node:path";
import { test } from "node:test";
import { installedCss, workspace } from "./consumer-install.mjs";
import { compile } from "./fixtures/nova-fluent/measure.mjs";

const playground = join(workspace, "playground");
const require = createRequire(join(playground, "package.json"));
const { chromium } = require("playwright");
const { createElement } = require("react");
const { renderToString } = require("react-dom/server");
const { FluentProvider, webLightTheme, teamsDarkTheme } = require("@fluentui/react-components");
const fixture = join(import.meta.dirname, "fixtures/nova-fluent");

const aliases = {};
for (const [token, names] of Object.entries({
  colorSubtleBackgroundHover: "accent sidebar-accent",
  colorNeutralForeground1: "foreground accent-foreground card-foreground popover-foreground secondary-foreground sidebar-foreground sidebar-accent-foreground",
  colorNeutralBackground1: "background card popover",
  colorNeutralBackground2: "secondary sidebar",
  colorNeutralBackground3: "muted",
  colorNeutralForeground3: "muted-foreground",
  colorNeutralStroke1: "border",
  colorNeutralStroke2: "sidebar-border",
  colorNeutralStrokeAccessible: "input",
  colorBrandBackground: "primary sidebar-primary chart-1",
  colorNeutralForegroundOnBrand: "primary-foreground sidebar-primary-foreground destructive-foreground",
  colorCompoundBrandStroke: "ring sidebar-ring",
  colorStatusDangerBackground3: "destructive",
  colorPaletteGreenBackground3: "chart-2",
  colorPaletteBerryBackground3: "chart-3",
  colorPaletteMarigoldBackground3: "chart-4",
  colorPaletteRedBackground3: "chart-5",
})) {
  for (const name of names.split(" ")) aliases[name] = token;
}

test("installed semantic colors follow nested providers and local boundaries without rewriting host aliases", async t => {
  const root = await mkdtemp(join(playground, ".tokens-"));
  t.after(() => rm(root, { recursive: true, force: true }));
  await copyFile(join(fixture, "base.css"), join(root, "base.css"));
  const source = await readFile(join(fixture, "nova.css"), "utf8") + `
    @theme inline { --color-company: var(--company); }
    :root { --primary: #123456; --company: #285935; }
    .dark { --primary: #abcdef; --company: #445566; }
  `;
  await writeFile(join(root, "fluent.css"), await installedCss(source));
  const probes = Object.keys(aliases).map(name =>
    createElement("span", { key: name, className: "bg-" + name }));
  const markup = renderToString(
    createElement(FluentProvider, { className: "fluent", theme: webLightTheme },
      createElement("div", { id: "outer" }, probes),
      createElement(FluentProvider, { theme: teamsDarkTheme },
        createElement("div", { id: "nested" }, probes),
        createElement("div", { id: "patch", "data-token-boundary": "", style: { "--colorBrandBackground": "#006633" } }, probes))),
  );
  const html = `<!doctype html><div id="light" class="bg-primary text-company"></div>
    <div class="dark"><div id="dark" class="bg-primary text-company"></div></div>${markup}`;
  const entry = join(root, "index.html");
  await writeFile(entry, html);
  const css = await compile(root, "fluent", [entry]);
  const browser = await chromium.launch();
  t.after(() => browser.close());
  const page = await browser.newPage();
  await page.setContent(html);
  await page.addStyleTag({ content: css });

  for (const [id, background, color] of [
    ["light", "rgb(18, 52, 86)", "rgb(40, 89, 53)"],
    ["dark", "rgb(171, 205, 239)", "rgb(68, 85, 102)"],
  ]) {
    assert.deepEqual(await page.locator("#" + id).evaluate(node => {
      const css = getComputedStyle(node);
      return [css.backgroundColor, css.color];
    }), [background, color], id);
  }

  for (const [id, theme] of [
    ["outer", webLightTheme], ["nested", teamsDarkTheme], ["patch", { ...teamsDarkTheme, colorBrandBackground: "#006633" }],
  ]) {
    const readings = await page.locator("#" + id).evaluate((boundary, aliases) =>
      Array.from(boundary.children, node => {
        const name = node.className.slice(3);
        const css = getComputedStyle(node);
        const token = css.getPropertyValue("--" + name).trim();
        const utility = css.backgroundColor;
        node.style.backgroundColor = "var(--" + aliases[name] + ")";
        return { name, token, utility, direct: css.backgroundColor };
      }), aliases);
    assert.equal(readings.length, Object.keys(aliases).length);
    for (const { name, token, utility, direct } of readings) {
      assert.equal(token, theme[aliases[name]], id + " --" + name);
      assert.equal(utility, direct, id + " bg-" + name);
    }
  }
});

test("every native theme reference resolves in the installed light and dark themes", async () => {
  const { css } = JSON.parse(await readFile(join(workspace, "registry.json"), "utf8")).items[0];
  const values = JSON.stringify(css);
  const names = new Set([...values.matchAll(/var\(--((?:color|spacing|strokeWidth|shadow|borderRadius|curve|duration|font|lineHeight)[A-Z]\w+)/g)].map(match => match[1]));
  for (const token of names) {
    for (const theme of [webLightTheme, teamsDarkTheme]) assert.ok(theme[token], token);
  }
  assert.doesNotMatch(values, /#[\da-f]{3,8}\b|\b(?:rgb|hsl|oklch)a?\(/i);
});
