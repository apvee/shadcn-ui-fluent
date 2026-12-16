import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { after, before, test } from "node:test";
import { chromium, type Browser } from "playwright";
import { preview, type PreviewServer } from "vite";

let server: PreviewServer;
let browser: Browser;

before(async () => {
  server = await preview({ preview: { host: "127.0.0.1", port: 0 } });
  browser = await chromium.launch();
});
after(async () => {
  await browser?.close();
  await server?.close();
});

async function open(t: import("node:test").TestContext, query: string) {
  const page = await browser.newPage({ permissions: ["clipboard-read", "clipboard-write"] });
  t.after(() => page.close());
  page.setDefaultTimeout(10000);
  const errors: string[] = [];
  page.on("pageerror", e => errors.push(e.message));
  page.on("console", msg => {
    if (/width\(0\) and height\(0\)/.test(msg.text())) errors.push(msg.text());
  });
  t.after(() => assert.deepEqual(errors, []));
  await page.goto(server.resolvedUrls!.local[0] + query);
  return page;
}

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

test("charts are measured after the examples become visible", async t => {
  const page = await open(t, "?component=chart");
  await page.waitForFunction(() => {
    const charts = document.querySelectorAll("[data-slot=chart]");
    return charts.length >= 10 && [...charts].every(el => el.querySelector("svg.recharts-surface")?.clientWidth);
  });
});

test("search, keyboard navigation, links and variant copy work together", async t => {
  const page = await open(t, "?view=gallery");
  await page.getByLabel("View source for invite team").click();
  await page.getByLabel("Copy code").click();
  assert.match(await page.evaluate(() => navigator.clipboard.readText()), /function InviteTeam/);
  await page.keyboard.press("Control+k");
  const search = page.getByLabel("Search components");
  assert.ok(await search.evaluate(el => document.activeElement === el));
  await search.fill("input group");
  await search.press("ArrowDown");
  await page.keyboard.press("Enter");
  const title = "Fluent appearances with a textarea and an add-on";
  await page.getByLabel("Copy link to " + title).click();
  assert.match(await page.evaluate(() => navigator.clipboard.readText()), /component=input-group#fluent-appearances-with-a-textarea-and-an-add-on$/);
  await page.getByLabel("View source for " + title).click();
  await page.getByLabel("Copy code").click();
  assert.match(await page.evaluate(() => navigator.clipboard.readText()), /kind="input-group-textarea"/);
});

test("the header fits both skins across responsive breakpoints", async t => {
  const page = await open(t, "");
  const header = page.locator("header.sticky");
  await header.getByLabel("Fluent accent").click();
  await page.getByRole("option", { name: "Teams purple" }).click();
  for (const skin of ["Fluent Design", "Nova"]) {
    await header.getByRole("tab", { name: skin }).click();
    for (const width of [320, 368, 390, 400, 768, 896, 1024, 1366]) {
      await page.setViewportSize({ width, height: 850 });
      assert.ok(await header.evaluate(el => el.scrollWidth <= el.clientWidth && el.scrollHeight <= el.clientHeight), skin + " " + width);
      const actions = header.locator(".playground-header-actions");
      assert.ok(await actions.evaluate(el => el.clientHeight <= 40), skin + " wrapped at " + width);
      if (skin === "Fluent Design") {
        const value = header.locator("[data-slot=select-value]");
        assert.ok(await value.evaluate(el => el.scrollWidth <= el.clientWidth), "Accent clipped at " + width);
      }
      if (width >= 400) {
        const suffix = header.getByText("Design", { exact: true });
        assert.ok(await suffix.evaluate(el => el.getBoundingClientRect().width > 1), "Design hidden at " + width);
      }
    }
  }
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
    readFileSync(new URL("../src/demos/local/sidebar/workspace.tsx", import.meta.url), "utf8"));
});

test("the page index follows the current fragment after navigation", async t => {
  const page = await open(t, "?component=alert#fluent-intents");
  const index = page.getByRole("button", { name: "On this page" });
  await index.click();
  const current = page.locator('[aria-current="location"]');
  assert.equal(await current.getAttribute("href"), "#fluent-intents");
  await page.getByRole("menuitem", { name: "API Reference" }).click();
  await page.waitForURL(/#api-reference$/);
  await current.waitFor({ state: "detached" });
  await page.waitForFunction(() => {
    const target = document.getElementById("api-reference")!;
    return Math.abs(target.getBoundingClientRect().top - parseFloat(getComputedStyle(target).scrollMarginTop)) < 2;
  });
  await index.click();
  await page.getByRole("menu", { name: "On this page" }).waitFor();
  assert.equal(await current.getAttribute("href"), "#api-reference");
});
