import assert from "node:assert/strict";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { join } from "node:path";
import { test } from "node:test";
import { routes, withInstalledTheme, workspace } from "./consumer-install.mjs";
import { checkPrefixes, compileConsumer, playwright, prepareApp, sha256 } from "./consumer-build.mjs";
import { native, optional, scans, utilityCases } from "./consumer-utilities.mjs";
import {
  checkComposition, checkDetection, checkLinks, checkMixedUsage,
  checkRecipes, checkScopedFonts, checkScopes, checkUtilities,
} from "./consumer-browser.mjs";
import { loadAsset, rehearsal, renderApp } from "./consumer-render.mjs";

const { inline } = JSON.parse(await readFile(new URL("./fixtures/fluent-contract.json", import.meta.url), "utf8"));
const output = join(workspace, "dist/consumer");
const guide = await readFile(join(workspace, "theme/README.md"), "utf8");
const sectionClasses = guide.match(/<section className="([^"]+)">/)?.[1];
const origins = ["fresh", "v0.9.0"];
const principal = ["none", "two", "all"];
const expected = new Set(routes.flatMap(route => origins.flatMap(origin =>
  (route === "archive" && origin === "fresh" ? Object.keys(scans) : principal).map(scan => [route, origin, scan].join(":")))));

function checkScan(asset, scan) {
  assert.ok(asset.css.length);
  const variants = new Set(Array.from(asset.css.matchAll(/\.((?:[\w-]+\\:)+fluent-[\w-]+)/g),
    match => match[1].replaceAll("\\", "")));
  assert.deepEqual([...variants], scan === "responsive" ? ["md:fluent-type-caption-1"] : [], scan);
  assert.deepEqual(asset.selectors, [...new Set([...native, ...scans[scan].names])].sort(), scan);
}

test("every installed scan reaches Chromium", async t => {
  assert.equal(utilityCases.length, 17);
  assert.equal(optional.length, 34);
  assert.equal(expected.size, 68);
  assert.ok(sectionClasses, "Include a scoped example in the package guide");
  await mkdir(output, { recursive: true });
  await writeFile(join(output, "assets.json"), "{}");
  const browser = await playwright.chromium.launch();
  t.after(() => browser.close());
  const results = new Map();
  const catalog = sha256(JSON.stringify([native, optional]));
  const principalHashes = new Map();
  for (const route of routes) {
    for (const origin of origins) {
      await withInstalledTheme(route, origin, async app => {
        await prepareApp(app);
        const rendered = await renderApp(app);
        if (route === "archive" && origin === "fresh") await checkPrefixes(app);
        let empty;
        for (const scan of route === "archive" && origin === "fresh" ? Object.keys(scans) : principal) {
          const key = [route, origin, scan].join(":");
          const page = await browser.newPage({ reducedMotion: "reduce" });
          try {
            const asset = await compileConsumer(app, scan);
            assert.equal(asset.resolvedTheme, app.resolvedTheme);
            checkScan(asset, scan);
            if (scan === "none") empty = asset;
            if (scan === "all") assert.throws(() => checkScan(asset, "none"));
            // Compare the entire compiled sheet with the custom 17 or all 34 utilities removed.
            if (scan.startsWith("control/")) assert.equal(sha256(asset.css), sha256(empty.css), scan);
            const checkHydration = await loadAsset(page, rendered, asset);
            if (scan === "two") await checkScopedFonts(page, sectionClasses);
            if (principal.includes(scan)) await checkScopes(page, scan);
            await checkDetection(page, scan);
            await checkUtilities(page, scan);
            if (scan.startsWith("mix/")) await checkMixedUsage(page, scan);
            if (scan === "all") {
              await checkRecipes(page, inline);
              await checkLinks(page);
              await checkComposition(page, createRequire(join(app.root, "package.json"))("cn").cn);
            }
            await checkHydration();
            if (app.previous && scan === "none") await rehearsal(browser, app.previous, rendered, asset);
            const { minified, gzip, brotli, selectors } = asset;
            // The all-utilities reference measured 352651 / 49790 / 37827
            // bytes. Keep about 6% for compiler changes in this larger app.
            assert.ok(minified < 375_000 && gzip < 53_000 && brotli < 40_000,
              JSON.stringify({ key, minified, gzip, brotli }));
            const hash = sha256(asset.css);
            if (principal.includes(scan)) {
              if (principalHashes.has(scan)) assert.equal(hash, principalHashes.get(scan), "Channel output drift");
              principalHashes.set(scan, hash);
            }
            results.set(key, { catalog, minified, gzip, brotli, selectors, hash,
              ...(app.previous && scan === "none" && { rollback: "passed" }),
              delta: { gzip: gzip - empty.gzip, brotli: brotli - empty.brotli } });
            await writeFile(join(output, "assets.json"), JSON.stringify(Object.fromEntries(results), null, 2));
          } catch (error) {
            await page.screenshot({ path: join(output, key.replaceAll(/[:/]/g, "-") + ".png") });
            throw new Error(`${key}: ${error.message}`, { cause: error });
          } finally {
            await page.close();
          }
        }
      });
    }
  }
  assert.deepEqual(new Set(results.keys()), expected);
});
