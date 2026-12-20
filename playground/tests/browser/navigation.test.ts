import assert from "node:assert/strict";
import { test } from "node:test";
import { type Page } from "playwright";
import { server, open, referenceReady } from "./fixtures.ts";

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

test("the catalog keeps keyboard access and its filter when only the root size changes", async t => {
  const page = await open(t, "?component=button", { width: 1024, height: 844 });
  const search = page.getByLabel("Search components");
  const trigger = page.getByRole("button", { name: "Open catalog" });
  await search.fill("input group");
  await page.evaluate(() => { document.documentElement.style.fontSize = "32px"; });
  await trigger.waitFor();
  await search.waitFor({ state: "hidden" });
  assert.ok(await trigger.evaluate(el => el === document.activeElement));
  await page.keyboard.press("Enter");
  const sheet = page.getByRole("dialog");
  await sheet.waitFor();
  assert.equal(await search.inputValue(), "input group");
  await search.press("ArrowDown");
  await page.keyboard.press("Enter");
  await sheet.waitFor({ state: "hidden" });
  await page.getByRole("heading", { name: "Input Group", exact: true }).first().waitFor();
  await page.keyboard.press("Control+k");
  await sheet.waitFor();
  await search.press("Escape");
  assert.equal(await search.inputValue(), "");
  await page.keyboard.press("Escape");
  await sheet.waitFor({ state: "hidden" });
  await trigger.press("Enter");
  await sheet.waitFor();
  await page.keyboard.press("Escape");
  await sheet.waitFor({ state: "hidden" });
  assert.ok(await trigger.evaluate(el => el === document.activeElement));
  await page.keyboard.press("Enter");
  await sheet.waitFor();
  await page.evaluate(() => { document.documentElement.style.fontSize = ""; });
  await sheet.waitFor({ state: "hidden" });
  await search.waitFor();
  assert.ok(await trigger.isHidden());
  assert.ok(await search.evaluate(el => el === document.activeElement));
});

async function checkInsetScroll(page: Page) {
  const content = page.locator(".playground-scroll");
  const top = page.getByRole("link", { name: "Back to top" });
  const header = page.locator(".playground-page-header");
  // The loading skeleton also renders example-content and can reset the scroll position.
  await content.locator("[data-example-title]").first().waitFor();
  await content.locator("[data-page-loading]").first().waitFor({ state: "detached" });
  assert.equal(await content.evaluate(el => el.scrollTop), 0);
  await top.waitFor({ state: "hidden" });
  const before = await header.boundingBox();
  await content.evaluate(el => { el.scrollTop = el.clientHeight; });
  await top.waitFor();
  assert.ok(await page.evaluate(() => window.scrollY === 0 &&
    document.documentElement.scrollHeight === window.innerHeight));
  const inset = (await content.boundingBox())!;
  const heading = (await header.boundingBox())!;
  assert.deepEqual(heading, before);
  assert.ok(heading.y + heading.height <= inset.y + 1);
  assert.ok(await content.evaluate(el => el.scrollTop > 0));
  await top.click();
  await top.waitFor({ state: "hidden" });
  assert.equal(await content.evaluate(el => el.scrollTop), 0);
  assert.equal(new URL(page.url()).hash, "#playground-content");
}

for (const width of [1280, 390]) {
  test(`the Playground scrolls inside its inset at ${width}px`, async t => {
    const page = await open(t, "?component=button", { width, height: 720 });
    await checkInsetScroll(page);
  });
}

test("Back to top still works after resizing from desktop to mobile", async t => {
  const page = await open(t, "?component=button", { width: 1280, height: 720 });
  await checkInsetScroll(page);
  await page.setViewportSize({ width: 390, height: 720 });
  // Wait for the mobile layout to render before scrolling the same fragment again.
  await page.getByLabel("Search components").waitFor({ state: "detached" });
  await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
  await checkInsetScroll(page);
});

test("Playground fades follow the remaining scroll distance at both edges", async t => {
  const page = await open(t, "?component=button");
  await page.locator("[data-slot=example-content]").first().waitFor();
  const content = page.locator(".playground-scroll");
  const edges = (distance: number, fromBottom = false) => content.evaluate(async (el, { distance, fromBottom }) => {
    el.scrollTop = fromBottom ? el.scrollHeight - el.clientHeight - distance : distance;
    await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
    return ["::before", "::after"].map(pseudo => Number(getComputedStyle(el, pseudo).opacity));
  }, { distance, fromBottom });
  assert.deepEqual(await edges(0), [0, 1]);
  assert.deepEqual(await edges(8), [0.5, 1]);
  assert.deepEqual(await edges(100), [1, 1]);
  assert.deepEqual(await edges(8, true), [1, 0.5]);
  assert.deepEqual(await edges(0, true), [1, 0]);
  await page.locator("#playground-content").evaluate(el => el.setAttribute("hidden", ""));
  assert.deepEqual(await edges(0), [0, 0]);
  await page.emulateMedia({ forcedColors: "active" });
  assert.equal(await content.evaluate(el => getComputedStyle(el, "::before").content), "none");
});

async function checkReferencePosition(page: import("playwright").Page) {
  await page.waitForFunction(() => {
    const target = document.getElementById("api-reference")!;
    const inset = document.querySelector(".playground-scroll")!;
    const offset = inset.getBoundingClientRect().top + parseFloat(getComputedStyle(target).scrollMarginTop);
    return Math.abs(target.getBoundingClientRect().top - offset) < 2;
  });
  assert.equal(await page.evaluate(() => document.activeElement?.id), "api-reference");
  await checkReferenceIndex(page);
}

async function checkReferenceIndex(page: import("playwright").Page) {
  await page.getByRole("button", { name: "On this page" }).click();
  const menu = page.getByRole("menu", { name: "On this page" });
  assert.equal(await menu.locator('[aria-current="location"]').getAttribute("href"), "#api-reference");
}

test("the page index follows the current fragment after navigation", async t => {
  const page = await open(t, "?component=alert#fluent-intents");
  await referenceReady(page);
  await page.getByRole("button", { name: "On this page" }).click();
  const current = page.locator('[aria-current="location"]');
  assert.equal(await current.getAttribute("href"), "#fluent-intents");
  await page.getByRole("menuitem", { name: "API Reference" }).click();
  await page.waitForURL(/#api-reference$/);
  await current.waitFor({ state: "detached" });
  await checkReferencePosition(page);
});

for (const action of ["direct", "menu", "scroll", "scrollbar", "focus", "fragment"] as const) {
  test("late API reference respects " + action + " navigation", async t => {
    const page = await open(t, "");
    let release!: () => void;
    const gate = new Promise<void>(resolve => { release = resolve; });
    t.after(() => release());
    const moduleUrl = "**/ComponentReference-*.js";
    await page.route(moduleUrl, async route => {
      await gate;
      await route.continue();
    });
    const hash = action === "menu" ? "#fluent-intents" : "#api-reference";
    // WebKit can delay load until the module held by this test is released.
    await Promise.all([
      page.waitForRequest(moduleUrl),
      page.goto(server.resolvedUrls!.local[0] + "?component=alert" + hash, { waitUntil: "domcontentloaded" }),
    ]);
    await page.locator("#fluent-intents").waitFor();
    if (action === "menu") {
      await page.getByRole("button", { name: "On this page" }).click();
      await page.getByRole("menuitem", { name: "API Reference" }).click();
    }
    await page.waitForFunction(() => document.activeElement?.id === "api-reference");
    await page.getByText("Loading reference…", { exact: true }).waitFor({ state: "attached" });
    const inset = page.locator(".playground-scroll");
    await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
    if (action === "scroll") {
      await inset.hover();
      const before = await inset.evaluate(el => el.scrollTop);
      await page.mouse.wheel(0, -300);
      await page.waitForFunction(y => document.querySelector(".playground-scroll")!.scrollTop < y, before);
    }
    if (action === "scrollbar") {
      // Scroll without a wheel or keyboard event, as with a native scrollbar.
      await inset.evaluate(el => { el.scrollTop -= 300; });
    }
    if (action === "fragment") {
      await page.evaluate(() => { location.hash = "fluent-intents"; });
      await page.waitForFunction(() => document.activeElement?.id === "fluent-intents");
    }
    const back = page.getByRole("link", { name: "Back to examples" });
    if (action === "focus") await back.focus();
    const position = await inset.evaluate(el => el.scrollTop);
    release();
    await referenceReady(page);
    if (action !== "menu" && action !== "direct") {
      await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
      assert.equal(await inset.evaluate(el => el.scrollTop), position);
      if (action === "focus") assert.ok(await back.evaluate(el => el === document.activeElement));
      if (action === "fragment") assert.equal(new URL(page.url()).hash, "#fluent-intents");
    } else {
      await checkReferencePosition(page);
    }
  });
}

test("the page index recognizes a short API reference at the scroll limit", async t => {
  const page = await open(t, "?component=alert");
  await page.setViewportSize({ width: 1280, height: 1200 });
  await page.locator("#fluent-intents").waitFor();
  const search = await referenceReady(page);
  await search.fill("no-such-property");
  await page.getByText("No matching props.", { exact: true }).waitFor();
  await page.getByRole("link", { name: "API Reference", exact: true }).click();
  await page.waitForURL(/#api-reference$/);
  assert.ok(await page.locator(".playground-scroll").evaluate(el => {
    const top = document.getElementById("api-reference")!.getBoundingClientRect().top;
    const rect = el.getBoundingClientRect();
    return el.scrollTop > 0 && el.scrollHeight - el.clientHeight - el.scrollTop < 1 &&
      top > rect.top + 20 && top < rect.bottom;
  }));
  await checkReferenceIndex(page);
});

test("history restores scroll for each catalog entry including repeated visits", async t => {
  const page = await open(t, "?component=button");
  const inset = page.locator(".playground-scroll");
  async function ready(title: string, top: number) {
    await page.locator("#playground-title").filter({ hasText: title }).waitFor();
    await referenceReady(page);
    await page.locator("[data-page-loading]").first().waitFor({ state: "detached" });
    await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
    assert.equal(await inset.evaluate(el => el.scrollTop), top);
  }
  await ready("Button", 0);
  await inset.evaluate(el => { el.scrollTop = 900; });
  await page.getByRole("link", { name: "Calendar", exact: true }).first().click();
  await ready("Calendar", 0);
  await inset.evaluate(el => { el.scrollTop = 1500; });
  await page.getByRole("link", { name: "Button", exact: true }).first().click();
  await ready("Button", 0);
  await page.goBack();
  await ready("Calendar", 1500);
  assert.equal(await page.evaluate(() => document.activeElement?.id), "playground-content");
  await page.goBack();
  await ready("Button", 900);
  await page.goForward();
  await ready("Calendar", 1500);
  await page.goForward();
  await ready("Button", 0);
});

test("same catalog page fragments preserve the current sidebar filter", async t => {
  const page = await open(t, "?component=button");
  const search = page.getByLabel("Search components");
  await referenceReady(page);
  await search.fill("calendar");
  await page.getByRole("link", { name: "API Reference", exact: true }).click();
  await page.waitForURL(/#api-reference$/);
  await page.goBack();
  await page.waitForURL(/component=button$/);
  assert.equal(await search.inputValue(), "calendar");
});

test("history restoration yields to manual scrolling while the API is loading", async t => {
  const page = await open(t, "");
  let release!: () => void;
  const gate = new Promise<void>(resolve => { release = resolve; });
  t.after(() => release());
  await page.route("**/ComponentReference-*.js", async route => {
    await gate;
    await route.continue();
  });
  const catalog = page.getByRole("navigation", { name: "Catalog" });
  await catalog.getByRole("link", { name: "Button", exact: true }).click();
  await page.locator("#example-variants-sizes").waitFor();
  const inset = page.locator(".playground-scroll");
  await inset.evaluate(el => { el.scrollTop = 900; });
  await catalog.getByRole("link", { name: "Introduction" }).click();
  await page.goBack();
  await page.locator("#example-variants-sizes").waitFor();
  await page.waitForFunction(() => document.querySelector(".playground-scroll")?.scrollTop === 900);
  await inset.evaluate(el => { el.scrollTop = 600; });
  await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
  release();
  await referenceReady(page);
  await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
  assert.equal(await inset.evaluate(el => el.scrollTop), 600);
});
