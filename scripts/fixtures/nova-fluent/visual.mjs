import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { join, resolve } from "node:path";

const playground = resolve("playground");
const require = createRequire(join(playground, "package.json"));
const { build } = require("vite");
const { chromium } = require("playwright");

export async function bundle(entry = "profile.tsx") {
  const result = await build({
    root: playground, configFile: false, publicDir: false, logLevel: "error",
    resolve: {
      alias: { "@": join(playground, "src") },
      dedupe: ["react", "react-dom", "@fluentui/react-components", "@base-ui/react", "react-day-picker"],
    },
    build: {
      write: false,
      rolldownOptions: { input: join(import.meta.dirname, entry), output: { format: "iife" } },
    },
  });
  return result.output.find(chunk => chunk.isEntry).code;
}

// Decode PNGs in Chromium to compare actual RGB values without a second image library.
export async function difference(page, left, right) {
  return page.evaluate(async urls => {
    const [a, b] = await Promise.all(urls.map(async url => {
      const image = new Image();
      image.src = url;
      await image.decode();
      const ctx = new OffscreenCanvas(image.width, image.height).getContext("2d");
      ctx.drawImage(image, 0, 0);
      return ctx.getImageData(0, 0, image.width, image.height).data;
    }));
    let changed = 0, overThreshold = 0;
    for (let i = 0; i < a.length; i += 4) {
      const max = Math.max(...[0, 1, 2].map(channel => Math.abs(a[i + channel] - b[i + channel])));
      if (max) changed++;
      if (max > 12) overThreshold++;
    }
    return { pixels: a.length / 4, changed, overThreshold };
  }, [left, right].map(buffer => "data:image/png;base64," + buffer.toString("base64")));
}

async function render(page, view, kind, app, directory, font) {
  const skin = kind === "main" ? 'data-skin="fluent"' : "";
  const scan = view === "scadenze" ? "extra" : "form";
  await page.setContent(`<!doctype html><html lang="it" ${skin}><body data-view="${view}"><div id="root"></div></body></html>`);
  await page.addStyleTag({ path: join(directory, `${kind}-${scan}.css`) });
  await page.addStyleTag({ content: `
    @font-face { font-family: "Geist Variable"; font-weight: 100 900; src: url(data:font/woff2;base64,${font}); }
    body { font-family: "Geist Variable", sans-serif; }
    *, *::before, *::after { animation: none !important; transition: none !important; }
  ` });
  await page.addScriptTag({ content: app });
  await page.getByText(scan === "extra" ? "Scadenze" : "Profilo", { exact: true }).waitFor();
  await page.evaluate(() => document.fonts.ready);
  if (view === "scadenze") {
    await page.getByText("dicembre 2026", { exact: true }).first().waitFor();
    await page.getByText("Una scadenza è superata").waitFor();
  } else {
    await page.getByLabel("Nome", { exact: true }).focus();
    if (view === "gruppo") await page.keyboard.press("Tab");
    if (view === "dialog" || view === "popover") {
      await page.getByRole("button", { name: view === "dialog" ? "Apri finestra" : "Dettagli" }).click();
      await page.locator(`[data-slot="${view}-content"][data-open]`).waitFor();
    } else {
      await page.locator(view === "gruppo" ? 'input[placeholder="Nome utente"]:focus-visible' : "#name:focus-visible").waitFor();
    }
  }
}

export async function compareViews(directory) {
  const app = await bundle();
  const font = await readFile(join(playground, "node_modules/@fontsource-variable/geist/files/geist-latin-wght-normal.woff2"), "base64");
  const csv = await readFile(join(import.meta.dirname, "baseline", "visual-comparison.csv"), "utf8");
  const baseline = csv.split("\n").filter(line => line.includes(";Final theme;")).map(line => line.split(";"));
  assert.equal(baseline.length, 7);
  // Repaint the full frame. Partial rasterization can change RGB rounding at field corners.
  const browser = await chromium.launch({ args: ["--disable-partial-raster"] });
  const views = [], errors = [];
  let mutation;
  try {
    // Keep the original fixture IDs in DOM attributes, screenshots and comparison.json.
    const viewsByName = { Profile: "profilo", Deadlines: "scadenze", "Input group": "gruppo", Popover: "popover", Dialog: "dialog" };
    for (const [name, theme, , pixels, , previous] of baseline) {
      const view = viewsByName[name];
      assert.ok(view && (theme === "Light" || theme === "Dark"), name + " " + theme);
      const mode = theme.toLowerCase();
      const viewport = { width: 380, height: view === "scadenze" ? 726 : 470 };
      const page = await browser.newPage({ viewport, colorScheme: mode, locale: "it-IT", timezoneId: "UTC", reducedMotion: "reduce" });
      page.on("pageerror", error => errors.push(error.message));
      page.setDefaultTimeout(5000);
      await page.clock.setFixedTime("2026-12-09T12:00:00Z");
      const images = {};
      for (const kind of ["main", "nova", "fluent"]) {
        await render(page, view, kind, app, directory, font);
        assert.equal(await page.locator("html.dark").count(), Number(mode === "dark"));
        if (kind === "fluent" && mutation === undefined) {
          const original = await page.screenshot();
          const style = await page.addStyleTag({ content: "[data-slot=card] { background: magenta !important }" });
          mutation = (await difference(page, images.main, await page.screenshot())).overThreshold;
          await style.evaluate(node => node.remove());
          assert.equal((await difference(page, original, await page.screenshot())).changed, 0, "Candidate did not recover");
        }
        images[kind] = await page.screenshot({ path: join(directory, `${kind}-${view}-${mode}.png`) });
      }
      const nova = await difference(page, images.main, images.nova);
      const fluent = await difference(page, images.main, images.fluent);
      assert.equal(fluent.pixels, Number(pixels));
      if (!views.length) assert.ok(mutation > nova.overThreshold, "Card background change went undetected");
      assert.ok(fluent.overThreshold < nova.overThreshold, `${view} ${mode} should be closer to main than Nova`);
      views.push({ view, mode, ...fluent, sincePrototype: fluent.overThreshold - Number(previous), nova });
      await page.close();
    }
    assert.deepEqual(errors, []);
    return { chromium: browser.version(), font: "Geist Variable Latin", mutation, views };
  } finally {
    await browser.close();
  }
}
