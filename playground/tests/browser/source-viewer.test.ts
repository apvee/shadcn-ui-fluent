import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { server, open, choosePalette } from "./fixtures.ts";

test("expanding a large file retains a single highlighted tree, scroll and keyboard focus", async t => {
  const page = await open(t, "?component=item");
  const trigger = page.getByLabel("View source for Default", { exact: true });
  await trigger.click();
  await page.getByRole("tab", { name: "Full file" }).click();
  const code = page.locator("pre[data-source-code]");
  await code.locator("[data-highlighted] span[style]").first().waitFor();
  const original = await code.elementHandle();
  await code.evaluate(pre => { pre.scrollTop = 500; });
  await page.getByLabel("Expand code").click();
  await page.getByRole("dialog").getByLabel("Restore code").waitFor();
  assert.equal(await code.count(), 1);
  assert.ok(await original!.evaluate(pre => pre.isConnected));
  assert.equal(await code.evaluate(pre => pre.scrollTop), 500);
  await code.evaluate(pre => { pre.scrollTop = 800; });
  await page.keyboard.press("Escape");
  await page.getByLabel("Expand code").waitFor();
  assert.equal(await code.evaluate(pre => pre.scrollTop), 800);
  await page.keyboard.press("Escape");
  await code.waitFor({ state: "detached" });
  assert.ok(await trigger.evaluate(el => el === document.activeElement));
});

test("typography samples follow the provider and offer a manual copy fallback", async t => {
  const page = await open(t, "?component=typography#example-demo", { width: 768, height: 900 });
  const demo = page.locator("#example-demo");
  const title = demo.locator("h3").filter({ hasText: "The Joke Tax" }).first();
  const metrics = () => title.evaluate(el => {
    const css = getComputedStyle(el);
    return [css.fontSize, css.lineHeight, css.fontWeight, el.clientHeight <= parseFloat(css.lineHeight) * 3];
  });
  assert.deepEqual(await metrics(), ["24px", "32px", "600", true]);
  await choosePalette(page, "teams", false);
  assert.equal(await title.evaluate(el => getComputedStyle(el).getPropertyValue("--colorBrandBackground").trim()), "#5b5fc7");
  await page.locator("header.sticky").getByRole("radio", { name: "Nova" }).check();
  assert.deepEqual(await metrics(), ["24px", "32px", "600", true]);
  await page.getByLabel("View source for Demo", { exact: true }).click();
  await page.getByRole("tab", { name: "Full file" }).click();
  const copy = page.getByLabel("Copy code", { exact: true });
  await copy.click();
  const file = readFileSync(new URL("../../src/demos/local/documented/typography-demo.tsx", import.meta.url), "utf8");
  assert.equal(await page.evaluate(() => navigator.clipboard.readText()), file);
  await page.context().clearPermissions();
  await page.evaluate(() => Object.defineProperty(navigator, "clipboard", { value: undefined }));
  await copy.click();
  await page.getByText("Select the code to copy it manually.").waitFor();
  assert.match(await page.locator("pre[data-source-code]").innerText(), /The Joke Tax/);
});

test("Sidebar variants copy the displayed layout and retain the original full file", async t => {
  const page = await open(t, "?component=sidebar");
  for (const [title, layout] of [["Right", "right"], ["Permanent", "fixed"], ["Controlled", "controlled"]]) {
    await page.getByLabel("View source for " + title, { exact: true }).click();
    await page.getByLabel("Copy code", { exact: true }).click();
    const text = await page.evaluate(() => navigator.clipboard.readText());
    assert.ok(text.includes('<SidebarExamples layout="' + layout + '" />'), title);
  }
  await page.getByRole("tab", { name: "Full file" }).click();
  await page.getByLabel("Copy code", { exact: true }).click();
  assert.equal(await page.evaluate(() => navigator.clipboard.readText()),
    readFileSync(new URL("../../src/demos/local/sidebar/workspace.tsx", import.meta.url), "utf8"));
});

test("all introduction snippets stay readable without horizontal scrolling", async t => {
  const page = await open(t, "", { width: 320, height: 800 });
  const guide = page.locator(".playground-introduction");
  await guide.waitFor();
  await guide.locator("details").evaluateAll(nodes => {
    for (const node of nodes) (node as HTMLDetailsElement).open = true;
  });
  await page.evaluate(() => document.fonts.ready);
  const snippets = guide.locator("pre");
  assert.equal(await snippets.count(), 3);
  assert.deepEqual(await snippets.evaluateAll(nodes => nodes
    .filter(node => node.scrollWidth > node.clientWidth + 1)
    .map(node => node.textContent?.slice(0, 40))), []);
});

test("appearance and intent examples expose their reusable source", async t => {
  const page = await open(t, "");
  for (const [component, title, source] of [
    ["alert", "Fluent intents", "AlertIntents"],
    ["card", "Fluent appearances", "CardAppearances"],
    ["input", "Fluent appearances", "FieldAppearances"],
  ]) {
    await page.goto(server.resolvedUrls!.local[0] + "?component=" + component);
    await page.getByLabel("View source for " + title, { exact: true }).click();
    await page.getByRole("tab", { name: "Full file" }).click();
    await page.getByLabel("Copy code", { exact: true }).click();
    const code = readFileSync(new URL("../../src/demos/" + source + ".tsx", import.meta.url), "utf8");
    assert.equal(await page.evaluate(() => navigator.clipboard.readText()), code);
  }
});

test("copied examples keep their semantic colors outside the catalog", async t => {
  const page = await open(t, "");
  for (const [query, selector, nova, fluent] of [
    ["", "#project-error", "--destructive", "--colorPaletteRedForeground1"],
    ["?component=message", "[data-slot=message-footer] span.text-destructive", "--destructive", "--colorStatusDangerForeground2"],
    ["?component=typography", "[data-slot=example-content] a.text-primary", "--primary", "--colorBrandForegroundLink"],
  ]) {
    if (query) await page.goto(server.resolvedUrls!.local[0] + query);
    else await page.locator("#control-state").selectOption("invalid");
    const samples = page.locator(selector);
    await samples.first().waitFor({ state: "attached" });
    for (const skin of ["Nova", "Fluent Design"]) {
      await page.locator("header.sticky").getByRole("radio", { name: skin }).check();
      const token = skin === "Nova" ? nova : fluent;
      const matches = await samples.evaluateAll((elements, token) => elements.map(el => {
        const copy = document.body.appendChild(el.cloneNode(false) as HTMLElement);
        const actual = getComputedStyle(copy).color;
        copy.style.color = "var(" + token + ")";
        const expected = getComputedStyle(copy).color;
        copy.remove();
        return actual === expected && getComputedStyle(el).color === expected;
      }), token);
      assert.ok(matches.length && matches.every(Boolean), selector + " " + skin);
    }
  }
});

test("copied transcript navigates from a keyboard-accessible portal", async t => {
  const page = await open(t, "");
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.locator(".playground").waitFor();
  const summary = page.getByText("Try the transcript outline", { exact: true });
  assert.equal(await summary.count(), 1);
  await summary.click();
  const trigger = page.getByRole("button", { name: "Open transcript outline" });
  for (const skin of ["Fluent Design", "Nova"]) {
    await page.locator("header.sticky").getByRole("radio", { name: skin, exact: true }).check();
    await trigger.press("Enter");
    const popup = page.locator("[data-slot=popover-content]");
    assert.equal(await popup.evaluate(el => !!el.closest(".fluent")), skin === "Fluent Design");
    const name = skin === "Fluent Design" ? /customer impact/ : /actions are open/;
    const button = popup.getByRole("button", { name });
    await button.press("Enter");
    await popup.locator('button[aria-current=location]').filter({ hasText: name }).waitFor();
    assert.equal(await button.evaluate(el => getComputedStyle(el).textDecorationLine), "underline", skin);
    assert.ok(await button.evaluate((el, token) => {
      const sample = el.appendChild(document.createElement("span"));
      sample.style.backgroundColor = "var(" + token + ")";
      const matches = getComputedStyle(el).backgroundColor === getComputedStyle(sample).backgroundColor;
      sample.remove();
      return matches;
    }, "--accent"), skin);
    assert.ok(await button.evaluate(el => el === document.activeElement));
    await page.keyboard.press("Escape");
    await popup.waitFor({ state: "hidden" });
    assert.ok(await trigger.evaluate(el => el === document.activeElement));
  }
});

test("copied Table examples keep only the density controls and text sample Fluent-specific", async t => {
  const page = await open(t, "?component=table");
  const sample = page.locator("#example-text-only");
  await sample.waitFor({ state: "attached" });
  for (const skin of ["Nova", "Fluent Design"]) {
    await page.locator("header.sticky").getByRole("radio", { name: skin }).check();
    const visible = await sample.evaluate(el => {
      const wrapper = el.closest("[data-slot=example-wrapper]")!;
      const copy = document.body.appendChild(wrapper.cloneNode(true) as HTMLElement);
      const result = [wrapper, copy].map(root =>
        ["[aria-label='Table density']", "#example-text-only", "#example-selected-rows"].map(
          selector => root.querySelector(selector)!.getClientRects().length > 0));
      copy.remove();
      return result;
    });
    const fluent = skin === "Fluent Design";
    assert.deepEqual(visible, [[fluent, fluent, true], [fluent, fluent, true]]);
  }
});
