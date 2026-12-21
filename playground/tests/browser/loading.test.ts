import assert from "node:assert/strict";
import { test } from "node:test";
import { open, referenceReady } from "./fixtures.ts";

test("charts are measured after the examples become visible", async t => {
  const page = await open(t, "?component=chart");
  await page.waitForFunction(() => {
    const charts = document.querySelectorAll("[data-slot=chart]");
    return charts.length >= 10 && [...charts].every(el => el.querySelector("svg.recharts-surface")?.clientWidth);
  });
});

for (const [module, destination] of [
  ["button-example", "Button"],
  ["ComponentReference", "Button"],
  ["Gallery", "Gallery"],
  ["ProviderExample", "Try a nested palette and dialog"],
]) {
  test("a failed module stays local to " + module, async t => {
    let page = await open(t, "");
    const pattern = "**/" + module + "-*.js";
    await page.route(pattern, route => route.abort());
    const trigger = module === "ProviderExample"
      ? page.getByText(destination, { exact: true })
      : page.getByRole("link", { name: destination, exact: true }).first();
    await Promise.all([page.waitForRequest(pattern), trigger.click()]);
    await page.locator('#playground-content [role="alert"]').filter({ hasText: "Reload the page" }).waitFor();
    if (module === "button-example") await referenceReady(page);
    if (module === "ComponentReference") await page.locator("#example-variants-sizes").waitFor();
    await page.getByRole("link", { name: "Calendar", exact: true }).first().click();
    await page.locator("#example-single").waitFor();
    if (module === "ComponentReference") {
      // The reference is shared by all pages. WebKit retains a failed import across reloads.
      await page.unroute(pattern);
      if (page.context().browser()?.browserType().name() === "webkit") {
        page = await open(t, new URL(page.url()).search);
      } else {
        await page.reload();
      }
      await page.locator("#example-single").waitFor();
    }
    await referenceReady(page);
    assert.equal(await page.getByText(/Reload the page/).count(), 0);
  });
}

test("button loads its examples without a request per shared icon", async t => {
  const page = await open(t, "?component=button");
  await referenceReady(page);
  await page.locator("#example-variants-sizes").waitFor();
  const scripts = await page.evaluate(() => performance.getEntriesByType("resource")
    .filter(entry => entry.name.endsWith(".js")).length);
  assert.ok(scripts < 30, "Button requested " + scripts + " JS files");
});

test("failed shared icons reject the whole demo without leaking preview errors", async t => {
  const page = await open(t, "");
  await page.route("**/demo-icons-*.js", route => route.abort());
  await page.getByRole("link", { name: "Button", exact: true }).first().click();
  await page.getByRole("alert").filter({ hasText: "Reload the page" }).waitFor();
  await referenceReady(page);
});
