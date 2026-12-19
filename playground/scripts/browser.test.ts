import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { after, before, test } from "node:test";
import { cn } from "cn";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { teamsDarkTheme, webLightTheme } from "@fluentui/react-components";
import { FluentDocumentProvider, SHADCN_FLUENT_RADIUS_TOKENS } from "@apvee/shadcn-ui-fluent";
import { layoutFixture, withProvider } from "./layout-fixture.ts";
import { galleryAccents, type GalleryAccent } from "../src/demos/preview/gallery-accents.ts";
import { chromium, type Browser, type Locator, type Page } from "playwright";
import { preview, type PreviewServer } from "vite";

let server: PreviewServer;
let browser: Browser;

before(async () => {
  server = await preview({ preview: { host: "127.0.0.1", port: 0 } });
  browser = await chromium.launch({ args: ["--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1"] });
});
after(async () => {
  await browser?.close();
  await server?.close();
});

async function open(t: import("node:test").TestContext, query: string, viewport?: { width: number; height: number }) {
  const page = await browser.newPage({ viewport, permissions: ["clipboard-read", "clipboard-write"] });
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

test("Fluent surface defaults yield to Tailwind gaps and leave chart text intact", async t => {
  const page = await open(t, "?component=chart");
  const card = page.locator("#example-area-chart [data-slot=card]");
  await card.waitFor();
  const gaps = () => card.evaluate(root => {
    const probe = document.createElement("div");
    root.append(probe);
    const measure = (slot: string, classes: string) => {
      probe.dataset.slot = slot;
      probe.className = classes;
      return getComputedStyle(probe).rowGap;
    };
    const result = [
      getComputedStyle(root.querySelector("[data-slot=card-header]")!).rowGap,
      getComputedStyle(root.querySelector("[data-slot=card-footer] .grid")!).rowGap,
      getComputedStyle(root.querySelector("[data-slot=card-footer] .leading-none")!).lineHeight,
      measure("card-footer", "flex"),
      measure("card-footer", "flex gap-2"),
      measure("empty-header", "flex gap-2"),
      measure("alert-dialog-header", "grid gap-1.5"),
      measure("sheet-content", "flex gap-4"),
      measure("sheet-content", "flex gap-6"),
      measure("card-header", "grid gap-1 gap-y-1"),
      measure("empty-header", "flex gap-2 gap-y-2 md:flex"),
      measure("card-header", "grid gap-1 lg:gap-6"),
      measure("empty-header", "flex gap-2 md:gap-2"),
      measure("sheet-content", "flex gap-4 md:gap-4"),
    ];
    probe.remove();
    return result;
  });
  const expected = ["4px", "8px", "14px", "normal", "8px", "8px", "6px", "16px", "24px", "4px", "8px"];
  assert.deepEqual(await gaps(), [...expected, "24px", "8px", "16px"]);
  await page.setViewportSize({ width: 390, height: 844 });
  assert.deepEqual(await gaps(), [...expected, "4px", "8px", "16px"]);
});

test("important display utilities preserve explicit vertical gaps on Fluent surfaces", async t => {
  // Compile consumer classes that do not occur in the Playground demos.
  const cases = [
    ["card-header", "grid", "gap-1"],
    ["alert-dialog-header", "grid", "gap-1.5"],
    ["sheet-content", "flex", "gap-4"],
    ["empty-header", "flex", "gap-2"],
  ].flatMap(([slot, display, gap]) => [
    `${display}! ${gap} gap-y-3`,
    `${display} ${gap} gap-y-3 md:${display}!`,
    `${display} ${gap} gap-y-3! md:${display}!`,
    `${display} ${gap} gap-y-3 md:!${display}`,
  ].map(classes => ({ slot, classes })));
  const html = withProvider('<main class="fluent">' +
    cases.map(({ slot, classes }) => `<div data-slot="${slot}" class="${classes}"></div>`).join("") + "</main>");
  const fixture = await layoutFixture(html);
  t.after(() => fixture.browser.close());
  const page = await fixture.browser.newPage();
  await page.setContent(`<style>${fixture.css}</style>` + html);
  for (const width of [390, 1280]) {
    await page.setViewportSize({ width, height: 800 });
    const gaps = await page.locator("[data-slot]").evaluateAll(nodes => nodes.map(el => getComputedStyle(el).rowGap));
    assert.deepEqual(gaps, cases.map(() => "12px"), `Explicit gap-y-3 at ${width}px`);
  }
});

test("Questionnaire keeps the stock standalone description next to its legend", async t => {
  const page = await open(t, "?component=questionnaire");
  const description = page.locator("#example-standalone [data-slot=questionnaire-description]").first();
  assert.equal(await description.evaluate(el =>
    el.getBoundingClientRect().top - el.previousElementSibling!.getBoundingClientRect().bottom
  ), 0);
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

test("catalog preferences work without storage and support arrow keys", async t => {
  const page = await open(t, "");
  await page.addInitScript(() => Object.defineProperty(window, "localStorage", {
    get() { throw new DOMException("Blocked", "SecurityError"); },
  }));
  await page.reload();
  const header = page.locator("header.sticky");
  await header.getByRole("radio", { name: "Fluent Design" }).press("ArrowLeft");
  assert.ok(await header.getByRole("radio", { name: "Nova" }).isChecked());
  await header.getByRole("radio", { name: "Dark" }).check();
  await page.locator(".playground.dark:not(.fluent)").waitFor();
});

test("document portals inherit real theme changes while Nova keeps the catalog mounted", async t => {
  const page = await open(t, "");
  assert.deepEqual(await page.locator(".playground").evaluate(el => {
    const { fontSize, lineHeight } = getComputedStyle(el);
    return [fontSize, lineHeight];
  }), ["16px", "24px"]);
  const input = page.locator("#project-name");
  await input.fill("Keep me");
  const original = await input.elementHandle();
  const header = page.locator("header.sticky");
  const rootToken = () => page.locator("html").evaluate(el => getComputedStyle(el).getPropertyValue("--colorBrandBackground").trim());
  assert.equal(await rootToken(), "#0f6cbd");
  await header.getByLabel("Fluent accent").click();
  const option = page.getByRole("option", { name: "Teams purple" });
  assert.equal(await option.evaluate(el => getComputedStyle(el).getPropertyValue("--colorBrandBackground").trim()), "#0f6cbd");
  await option.click();
  assert.equal(await rootToken(), "#5b5fc7");
  await header.getByRole("radio", { name: "Nova" }).check();
  assert.equal(await rootToken(), "");
  assert.equal(await input.inputValue(), "Keep me");
  assert.ok(await original!.evaluate(el => el.isConnected));
});

test("the live catalog and its body portals share the public document provider profile", async t => {
  const page = await open(t, "");
  const consumer = await browser.newPage();
  t.after(() => consumer.close());
  const radii = Object.keys(SHADCN_FLUENT_RADIUS_TOKENS);
  const names = [...radii, "colorBrandBackground", "colorNeutralBackground1", "spacingHorizontalM", "spacingVerticalS"];
  const tokens = (el: Element, names: string[]) =>
    names.map(name => getComputedStyle(el).getPropertyValue("--" + name).trim());
  for (const [accent, theme] of [["web", webLightTheme], ["teams", teamsDarkTheme]] as const) {
    await consumer.setContent(renderToStaticMarkup(createElement(FluentDocumentProvider, { theme, children: createElement("main") })));
    const expected = await consumer.locator("main").evaluate(tokens, names);
    assert.deepEqual(expected.slice(0, radii.length), Object.values(SHADCN_FLUENT_RADIUS_TOKENS));
    await choosePalette(page, accent, accent === "teams");
    assert.deepEqual(await page.locator(".playground").evaluate(tokens, names), expected);
    await page.getByLabel("Fluent accent").click();
    assert.deepEqual(await page.getByRole("option").first().evaluate(tokens, names), expected);
    await page.keyboard.press("Escape");
  }
});

test("activation follows the host even when preferences disagree", async t => {
  const context = await browser.newContext();
  t.after(() => context.close());
  const page = await context.newPage();
  await page.goto(server.resolvedUrls!.local[0] + "?component=sidebar");
  const frame = page.frameLocator("main iframe").first();
  const floating = page.locator('iframe[title="Sidebar Floating"]');
  await floating.scrollIntoViewIfNeeded();
  const email = floating.contentFrame().getByLabel("Email", { exact: true });
  await email.fill("keep@example.com");
  const field = await email.elementHandle();
  const header = page.locator("header.sticky");
  await header.getByRole("radio", { name: "Nova" }).check();
  await frame.locator(".playground:not(.fluent)").waitFor();
  await floating.contentFrame().locator(".playground:not(.fluent)").waitFor();
  assert.ok(await field!.evaluate(el => el.isConnected));
  assert.equal(await email.inputValue(), "keep@example.com");
  const other = await context.newPage();
  await other.goto(server.resolvedUrls!.local[0]);
  await other.getByRole("radio", { name: "Dark", exact: true }).check();
  await other.locator(".playground.dark.fluent").waitFor();
  assert.equal(await frame.locator(".playground:not(.fluent):not(.dark)").count(), 1);
  const standalone = await context.newPage();
  const url = await page.locator("main iframe").first().evaluate(frame => (frame as HTMLIFrameElement).src);
  await standalone.goto(url);
  await standalone.locator(".playground.fluent.dark").waitFor();
  await header.getByRole("radio", { name: "Fluent Design" }).check();
  await standalone.locator(".playground.fluent:not(.dark)").waitFor();
  await header.getByLabel("Fluent accent").click();
  await page.getByRole("option", { name: "Teams purple" }).click();
  await frame.locator(".playground[data-gallery-accent=teams]:not(.dark)").waitFor();
  await header.getByRole("radio", { name: "Dark", exact: true }).check();
  await frame.locator("html.dark.fluent").waitFor();
  assert.equal(await frame.locator("html").evaluate(el => getComputedStyle(el).colorScheme), "dark");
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
  const file = readFileSync(new URL("../src/demos/local/documented/typography-demo.tsx", import.meta.url), "utf8");
  assert.equal(await page.evaluate(() => navigator.clipboard.readText()), file);
  await page.context().clearPermissions();
  await page.evaluate(() => Object.defineProperty(navigator, "clipboard", { value: undefined }));
  await copy.click();
  await page.getByText("Select the code to copy it manually.").waitFor();
  assert.match(await page.locator("pre[data-source-code]").innerText(), /The Joke Tax/);
});

test("interaction guide preserves edits and exposes native control states", async t => {
  const page = await open(t, "?#interaction-states");
  const section = page.locator("#interaction-states");
  const input = section.getByLabel("Project name");
  await input.fill("Review");
  const mode = section.getByLabel("Control state");
  await mode.selectOption("invalid");
  assert.equal(await input.getAttribute("aria-invalid"), "true");
  await mode.selectOption("readonly");
  assert.equal(await input.isEditable(), false);
  await mode.selectOption("disabled");
  assert.ok(await input.isDisabled());
  const reset = section.getByRole("button", { name: "Reset" });
  assert.ok(await reset.isDisabled());
  await mode.selectOption("default");
  assert.equal(await input.inputValue(), "Review");
  await mode.press("Tab");
  await section.getByText("Focus visible", { exact: true }).first().waitFor();
  await reset.hover();
  await section.getByText("Hover", { exact: true }).last().waitFor();
  await page.mouse.down();
  await section.getByText("Pressed", { exact: true }).waitFor();
  await page.mouse.up();
  assert.equal(await input.inputValue(), "Design review");
});

test("the header fits both skins across responsive breakpoints", async t => {
  const page = await open(t, "");
  const header = page.locator("header.sticky");
  await header.getByLabel("Fluent accent").click();
  await page.getByRole("option", { name: "Teams purple" }).click();
  for (const skin of ["Fluent Design", "Nova"]) {
    await header.getByRole("radio", { name: skin }).click();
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
    await page.setViewportSize({ width: 1280, height: 900 });
    await page.evaluate(() => { document.documentElement.style.zoom = "200%"; });
    assert.ok(await header.evaluate(el => el.scrollWidth <= el.clientWidth), skin + " zoom");
    await page.evaluate(() => { document.documentElement.style.zoom = ""; });
  }
});

test("the shell leaves room for examples and all header controls as text grows", async t => {
  const page = await open(t, "?component=button");
  await page.locator("[data-example-title]").first().waitFor();
  for (const dir of ["ltr", "rtl"]) {
    await page.evaluate(dir => { document.documentElement.dir = dir; }, dir);
    for (const root of [16, 20, 32]) {
      await page.evaluate(root => { document.documentElement.style.fontSize = root + "px"; }, root);
      for (const width of [320, 390, 767, 768, 1024, 1440]) {
        await page.setViewportSize({ width, height: 844 });
        const layout = await page.evaluate(async () => {
          await document.fonts.ready;
          await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
          const header = document.querySelector("header.sticky")!;
          const main = document.querySelector("main.playground-content")!;
          const preview = main.querySelector("[data-slot=example-content]")!;
          const controls = Array.from(header.querySelectorAll("a, input[type=radio], button"));
          return {
            dir: getComputedStyle(header).direction,
            width: document.documentElement.scrollWidth,
            header: header.scrollWidth,
            main: main.clientWidth,
            preview: preview.clientWidth,
            content: main.querySelector(".playground-scroll")!.clientHeight,
            usable: controls.filter(control => {
              const { width, height, left, right } = control.getBoundingClientRect();
              return width >= 24 && height >= 24 && left >= 0 && right <= innerWidth;
            }).length,
            expected: controls.filter(control => control.getClientRects().length).length,
          };
        });
        const context = JSON.stringify({ viewport: width, root, ...layout });
        assert.equal(layout.dir, dir, context);
        assert.equal(layout.width, width, context);
        assert.equal(layout.header, width, context);
        assert.ok(layout.usable === layout.expected && layout.usable >= 7 && layout.content > 240, context);
        if (width <= 768) {
          assert.equal(layout.main, width, context);
          assert.ok(layout.preview >= Math.min(width - 120, 500), context);
        }
      }
    }
  }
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

test("keyboard users can reach either end of wide examples without moving the page sideways", async t => {
  const page = await open(t, "?component=button-group", { width: 320, height: 844 });
  await page.evaluate(() => { document.documentElement.style.fontSize = "32px"; });
  const pane = page.locator("#example-pagination [data-slot=example-content]");
  for (const dir of ["ltr", "rtl"]) {
    await page.evaluate(dir => { document.documentElement.dir = dir; }, dir);
    await page.waitForFunction(dir => getComputedStyle(document.querySelector("main")!).direction === dir, dir);
    const buttons = pane.getByRole("button");
    for (const target of [buttons.first(), buttons.last(), buttons.first()]) {
      await target.focus();
      assert.ok(await target.evaluate(el => {
        const bounds = el.getBoundingClientRect();
        const clip = el.closest("[data-slot=example-content]")!.getBoundingClientRect();
        return bounds.left >= clip.left - 1 && bounds.right <= clip.right + 1 &&
          el.contains(document.elementFromPoint(bounds.x + bounds.width / 2, bounds.y + bounds.height / 2));
      }), dir);
    }
    assert.equal(await page.locator(".playground-scroll").evaluate(el => el.scrollLeft), 0);
    await page.getByLabel("View source for Pagination", { exact: true }).press("Enter");
    await page.locator("pre[data-source-code]").waitFor();
    await page.getByLabel("Expand code").press("Enter");
    await page.getByRole("dialog").waitFor();
    await page.keyboard.press("Escape");
    await page.getByLabel("Close source").press("Enter");
  }
});

test("Calendar With Presets scrolls to both ends of a week at 200% text size", async t => {
  const page = await open(t, "?component=calendar", { width: 320, height: 844 });
  const body = page.locator("#example-with-presets [data-slot=card-content]");
  const days = body.locator("tbody tr").nth(1).locator("button[data-day]");
  await days.first().waitFor();
  await page.evaluate(() => { document.documentElement.style.fontSize = "32px"; });
  for (const skin of ["Fluent Design", "Nova"]) {
    await page.locator("header.sticky").getByRole("radio", { name: skin }).check();
    for (const dir of ["ltr", "rtl"]) {
      await page.evaluate(dir => { document.documentElement.dir = dir; }, dir);
      await page.waitForFunction(dir => getComputedStyle(document.querySelector("main")!).direction === dir, dir);
      const context = `${skin} ${dir}`;
      assert.equal(await days.count(), 7, context);
      assert.ok(await body.evaluate(el =>
        el.scrollWidth > el.clientWidth && getComputedStyle(el).overflowX === "auto"), context);
      for (const day of [days.first(), days.last(), days.first()]) {
        await day.focus();
        assert.ok(await day.evaluate(el => {
          const box = el.getBoundingClientRect();
          const clip = el.closest("[data-slot=card-content]")!.getBoundingClientRect();
          return document.activeElement === el && box.left >= clip.left - 1 && box.right <= clip.right + 1;
        }), context);
      }
    }
  }
});

test("Questionnaire Resume keeps all three actions separate at 200% text size", async t => {
  const page = await open(t, "?component=questionnaire", { width: 320, height: 844 });
  const actions = page.locator("#example-resume [data-slot=questionnaire-actions]");
  await actions.waitFor();
  await page.evaluate(() => { document.documentElement.style.fontSize = "32px"; });
  for (const skin of ["Fluent Design", "Nova"]) {
    await page.locator("header.sticky").getByRole("radio", { name: skin }).check();
    for (const dir of ["ltr", "rtl"]) {
      await page.evaluate(dir => { document.documentElement.dir = dir; }, dir);
      await page.waitForFunction(dir => getComputedStyle(document.querySelector("main")!).direction === dir, dir);
      const context = `${skin} ${dir}`;
      const buttons = actions.getByRole("button");
      assert.deepEqual(await buttons.allTextContents(), ["Reset changes", "Previous", "Next"], context);
      const overlap = await buttons.evaluateAll(nodes => {
        const boxes = nodes.map(node => node.getBoundingClientRect());
        return boxes.some((a, i) => boxes.slice(i + 1).some(b =>
          a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom));
      });
      assert.equal(overlap, false, context);
    }
  }
});

test("narrow previews leave room for avatar counts with compact spacing and large text", async t => {
  const page = await open(t, "?component=card", { width: 320, height: 844 });
  const count = page.locator("#example-meeting-notes [data-slot=avatar-group-count]");
  await count.waitFor();
  await page.addStyleTag({ content: `
    html { font-size: 32px; }
    .fluent, .fluent .fui-FluentProvider {
      --spacingHorizontalS: 6px;
      --spacingHorizontalM: 9px;
      --spacingHorizontalL: 12px;
    }
  ` });
  for (const dir of ["ltr", "rtl"]) {
    await page.evaluate(dir => { document.documentElement.dir = dir; }, dir);
    await page.waitForFunction(dir => getComputedStyle(document.querySelector("main")!).direction === dir, dir);
    assert.ok(await count.evaluate(el => {
      const bounds = el.getBoundingClientRect();
      const card = el.closest("[data-slot=card]")!.getBoundingClientRect();
      return bounds.left >= card.left && bounds.right <= card.right;
    }), dir);
  }
});

test("large text leaves room for the visible carousel slide between the outside arrows", async t => {
  const page = await open(t, "?component=carousel", { width: 320, height: 844 });
  await page.evaluate(() => { document.documentElement.style.fontSize = "32px"; });
  for (const id of ["plugin", "rtl"]) {
    const demo = page.locator("#example-" + id);
    const card = demo.locator("[data-slot=card]").first();
    assert.ok(await card.evaluate(el => {
      const label = el.querySelector("span")!.getBoundingClientRect();
      const bounds = el.getBoundingClientRect();
      return label.left >= bounds.left && label.right <= bounds.right;
    }), id);
    await demo.getByRole("button", { name: "Next slide" }).press("Enter");
    const previous = demo.getByRole("button", { name: "Previous slide" });
    assert.ok(await previous.isEnabled());
    await previous.press("Enter");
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

async function referenceReady(page: import("playwright").Page) {
  const section = page.locator('section[aria-labelledby="api-reference"]');
  const search = section.getByRole("searchbox", { name: "Search props" });
  const failure = section.getByRole("alert");
  await search.or(failure).first().waitFor();
  assert.ok(await search.isVisible(), "API reference unavailable. Build the Playground with pnpm build:playground.");
  return search;
}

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

// Exercise the installed Nova markup, including the classes retained by cn().
async function example(page: import("playwright").Page, component: string, selector: string) {
  await page.goto(server.resolvedUrls!.local[0] + "?component=" + component);
  const target = page.locator("main [data-slot=example-content] " + selector).first();
  await target.waitFor({ state: "attached" });
  return target;
}

test("indeterminate Progress matches a standalone control in both skins", async t => {
  const page = await open(t, "?component=progress");
  const bar = page.getByRole("progressbar", { name: "Upload in progress" });
  for (const skin of ["Nova", "Fluent Design"]) {
    await page.locator("header.sticky").getByRole("radio", { name: skin }).check();
    assert.equal(await bar.getAttribute("aria-valuenow"), null);
    for (const reducedMotion of ["no-preference", "reduce"] as const) {
      await page.emulateMedia({ reducedMotion });
      const [catalog, standalone] = await bar.evaluate(el => {
        const copy = document.body.appendChild(el.cloneNode(true) as HTMLElement);
        const measure = (root: Element) => {
          const indicator = root.querySelector("[data-slot=progress-indicator]")!;
          return [getComputedStyle(indicator).animationName, indicator.getBoundingClientRect().width > 0];
        };
        const result = [measure(el), measure(copy)];
        copy.remove();
        return result;
      });
      assert.deepEqual(catalog, standalone, skin + " " + reducedMotion);
      if (skin === "Fluent Design") {
        assert.equal(catalog[1], true, "Indeterminate progress must have a visible indicator");
        assert.equal(catalog[0], reducedMotion === "reduce" ? "fluent-progress-pulse" : "fluent-progress-slide");
      }
    }
  }
});

test("Fluent feedback preserves badge insets and respects reduced motion", async t => {
  const page = await open(t, "");
  const badge = await example(page, "badge", "[data-slot=badge].px-2");
  assert.deepEqual(await badge.evaluate(el => {
    const css = getComputedStyle(el);
    return [css.height, css.paddingInlineStart, css.fontWeight];
  }), ["20px", "8px", "600"]);
  const bar = await example(page, "progress", "[data-slot=progress]:not([data-indeterminate]) [data-slot=progress-indicator]");
  assert.equal(await bar.evaluate(el => getComputedStyle(el).transitionDuration), "0.2s");
  await page.emulateMedia({ reducedMotion: "reduce" });
  assert.equal(await bar.evaluate(el => getComputedStyle(el).transitionDuration), "0s");
  const skeleton = await example(page, "skeleton", "[data-slot=skeleton]");
  assert.equal(await skeleton.evaluate(el => getComputedStyle(el).animationName), "none");
});

const checks = {
  badge: "[data-slot=badge].text-primary.underline-offset-4",
  attachment: "[data-slot=attachment][data-state=error] [data-slot=attachment-description]",
  bubble: "[data-slot=bubble][data-variant=destructive] > [data-slot=bubble-content]",
  "code-block": "[data-slot=code-block-line][data-variant=removed]",
  progress: "[data-slot=progress]:not([data-indeterminate]) [data-slot=progress-indicator]",
  questionnaire: "[data-slot=questionnaire-error]",
  "scroll-area": "[data-slot=scroll-area-thumb]",
  slider: "[data-slot=slider]:not([data-disabled]) [data-slot=slider-range]",
  tabs: "[data-slot=tabs-trigger]:not(:disabled, [aria-disabled=true], [data-disabled], [data-active])",
  trace: ":is([data-slot=trace-line][data-status=error], [data-slot=trace-line][data-status=pending], [data-slot=trace-description])",
};

// Composite translucent ink over the actual stack of solid surfaces in sRGB.
function contrast(el: Element, graphic: boolean | "outline") {
  const ctx = document.createElement("canvas").getContext("2d", { willReadFrequently: true })!;
  const luminance = () => {
    const [r, g, b] = Array.from(ctx.getImageData(0, 0, 1, 1).data, byte => {
      const c = byte / 255;
      return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  };
  const paint = (color: string) => {
    ctx.fillStyle = color;
    ctx.fillRect(0, 0, 1, 1);
  };
  const layers = [];
  for (let node = graphic === true ? el.parentElement : el; node; node = node.parentElement) {
    layers.unshift(getComputedStyle(node).backgroundColor);
  }
  layers.forEach(paint);
  const surface = luminance();
  for (let node: Element | null = el; node; node = node.parentElement) ctx.globalAlpha *= Number(getComputedStyle(node).opacity);
  const css = getComputedStyle(el, el.matches("[data-slot=code-block-line]") ? "::after" : null);
  paint(graphic === "outline" ? css.outlineColor : graphic ? css.backgroundColor : css.color);
  const ink = luminance();
  return (Math.max(ink, surface) + 0.05) / (Math.min(ink, surface) + 0.05);
}

async function choosePalette(page: Page, accent: GalleryAccent, dark: boolean) {
  const header = page.locator("header.sticky");
  await header.getByRole("radio", { name: dark ? "Dark" : "Light", exact: true }).check();
  if (await page.locator(".playground").getAttribute("data-gallery-accent") !== accent) {
    await header.getByLabel("Fluent accent").click();
    await page.getByRole("option", { name: galleryAccents[accent] }).click();
  }
}

test("Fluent text and graphical indicators keep contrast across six palettes", async t => {
  const page = await open(t, "");
  await page.emulateMedia({ reducedMotion: "reduce" });
  for (const [component, selector] of Object.entries(checks)) {
    if (component === "questionnaire") {
      await example(page, component, "[data-slot=questionnaire]");
      await page.locator("[data-slot=questionnaire]").filter({ hasText: "Enterprise is not available" })
        .first().locator("[data-slot=questionnaire-submit]").click();
    } else {
      await example(page, component, selector);
    }
    await page.addStyleTag({ content: "*, *::after { transition: none !important; animation: none !important; }" });
    const graphic = ["slider", "progress", "scroll-area"].includes(component);
    const targets = page.locator("main [data-slot=example-content] " + selector + ":visible");
    await targets.first().waitFor();
    for (const accent of ["web", "teams", "office"] as const) {
      for (const dark of [false, true]) {
        await choosePalette(page, accent, dark);
        // Measure the first visible sample of each state, including pending and failed traces.
        const samples = component === "trace"
          ? ["[data-status=pending]", "[data-status=error]", "[data-slot=trace-description]"]
              .map(part => targets.and(page.locator(part)).first())
          : [targets.first()];
        for (const sample of samples) {
          const ratio = await sample.evaluate(contrast, graphic);
          assert.ok(ratio >= (graphic ? 3 : 4.5), `${component} ${accent} dark=${dark} contrast ${ratio}`);
        }
      }
    }
  }
});

test("Fluent grouped selects leave room to read the typed value", async t => {
  const page = await open(t, "?component=button-group");
  for (const width of [320, 390, 1440]) {
    await page.setViewportSize({ width, height: 844 });
    for (const id of ["with-select", "with-select-and-input"]) {
      const input = page.locator(`#example-${id} input[data-slot=input]`);
      await input.fill("123.45");
      const fits = await input.evaluate(el => {
        const css = getComputedStyle(el);
        const context = document.createElement("canvas").getContext("2d")!;
        context.font = css.font;
        const space = el.clientWidth - parseFloat(css.paddingLeft) - parseFloat(css.paddingRight);
        return space > context.measureText((el as HTMLInputElement).value).width;
      });
      assert.ok(fits, `${id} at ${width}px`);
    }
  }
});

test("Fluent groups preserve standalone Select sizing and normal button padding", async t => {
  const page = await open(t, "?component=button-group");
  const trigger = page.locator("#example-with-select [data-slot=select-trigger]");
  const minimum = await trigger.evaluate(el => {
    const group = el.parentElement!.cloneNode(true) as HTMLElement;
    group.querySelector("[data-slot=input]")!.remove();
    el.parentElement!.after(group);
    const min = getComputedStyle(group.querySelector("[data-slot=select-trigger]")!).minWidth;
    group.remove();
    return min;
  });
  assert.equal(minimum, "auto");
  const button = page.locator("#example-basic [data-slot=button]").first();
  assert.equal(await button.evaluate(el => getComputedStyle(el).paddingInlineStart), "10px");
});

test("Fluent horizontal button groups fit narrow rows without clipping labels", async t => {
  const page = await open(t, "");
  for (const component of ["button-group", "button"]) {
    await example(page, component, "[data-slot=button-group]");
    for (const width of [320, 390, 1440]) {
      await page.setViewportSize({ width, height: 844 });
      for (const dir of ["ltr", "rtl"]) {
        await page.locator("main.playground-content").evaluate((el, dir) => el.setAttribute("dir", dir), dir);
        const overflow = await page.locator("main [data-slot=example-content] [data-slot=button-group]:visible")
          .evaluateAll(groups => groups.flatMap(group => [group, ...group.querySelectorAll("button")]
            .filter(el => el.scrollWidth > el.clientWidth + 1)
            .map(el => el.closest("[data-example-title]")?.id)));
        if (component === "button-group") {
          const numbers = page.locator("#example-pagination [data-slot=button]");
          const widths = await numbers.evaluateAll(buttons => buttons.map(el => el.getBoundingClientRect().width));
          assert.ok(widths.length && Math.min(...widths) >= 24, `Pagination ${width}px ${dir}: ${widths}`);
          const rtl = page.locator("#example-rtl [data-slot=example-content]");
          assert.ok(await rtl.evaluate(el => el.scrollWidth <= el.clientWidth), "RTL example overflows");
        }
        assert.deepEqual(overflow, [], `${component} ${width}px ${dir}: ${overflow.join(", ")}`);
      }
    }
  }
});

test("stock Button sizes keep the original Fluent radii across skin changes", async t => {
  const page = await open(t, "?component=button");
  const buttons = page.locator("main [data-slot=example-content]").first()
    .getByRole("button", { name: "Default", exact: true });
  await buttons.first().waitFor();
  for (const skin of ["Fluent Design", "Nova", "Fluent Design"]) {
    await page.locator("header.sticky").getByRole("radio", { name: skin }).check();
    const sizes = await buttons.evaluateAll(async nodes => {
      await Promise.all(nodes.flatMap(node => node.getAnimations().map(animation => animation.finished)));
      return nodes.map(node => {
        const style = getComputedStyle(node);
        return [style.height, style.borderRadius];
      });
    });
    assert.deepEqual(sizes, skin === "Nova"
      ? [["24px", "8px"], ["28px", "8px"], ["32px", "10px"], ["36px", "10px"]]
      : [["24px", "6px"], ["28px", "6px"], ["32px", "8px"], ["36px", "8px"]]);
  }
});

test("Fluent buttons size to content and respect explicit widths", async t => {
  const page = await open(t, "");
  const button = await example(page, "button", "[data-slot=button].h-8");
  const small = page.locator("main [data-slot=example-content] [data-slot=button].h-7").first();
  assert.equal(await small.evaluate(el => getComputedStyle(el).height), "28px");
  const widths = await button.evaluate(source => {
    const row = document.createElement("div");
    row.style.cssText = "display:flex;gap:8px;width:200px";
    source.after(row);
    const first = source.cloneNode(true) as HTMLElement;
    first.textContent = "OK";
    row.append(first, first.cloneNode(true));
    const metrics = [first.offsetHeight, getComputedStyle(first).fontWeight, first.offsetWidth];
    row.style.width = "180px";
    metrics.push(first.offsetWidth, row.scrollWidth);
    first.classList.add("w-16");
    metrics.push(first.offsetWidth);
    row.remove();
    return metrics;
  });
  const [height, weight, intrinsic, narrow, row, explicit] = widths;
  assert.deepEqual([height, weight, row, explicit], [32, "500", 180, 64]);
  assert.ok(intrinsic === narrow && Number(intrinsic) < 86);
});

test("Fluent switch travel follows direction and slider focus survives forced colors", async t => {
  const page = await open(t, "");
  await page.emulateMedia({ reducedMotion: "reduce" });
  for (const [size, w, h] of [["default", 32, 18.4], ["sm", 24, 14]] as const) {
    const control = await example(page, "switch", `[data-slot=switch][data-size=${size}]:not([data-disabled])`);
    for (const dir of ["ltr", "rtl"]) {
      await control.evaluate((el, dir) => el.setAttribute("dir", dir), dir);
      for (const rem of [16, 20, 32]) {
        await page.evaluate(rem => document.documentElement.style.fontSize = rem + "px", rem);
        for (let step = 0; step < 2; step++) {
          const metrics = await control.evaluate(el => {
            const track = el.getBoundingClientRect();
            const thumb = el.querySelector("[data-slot=switch-thumb]")!.getBoundingClientRect();
            const right = el.hasAttribute("data-checked") !== (el.getAttribute("dir") === "rtl");
            return [track.width, track.height, thumb.width, right ? track.right - thumb.right : thumb.left - track.left];
          });
          const expected = [w, h, Math.min(rem * (size === "sm" ? 0.75 : 1), h - 2), 1];
          assert.ok(metrics.every((value, i) => Math.abs(value - expected[i]) < 0.05),
            JSON.stringify({ size, dir, rem, metrics, expected }));
          await control.click();
        }
      }
      await page.evaluate(() => document.documentElement.style.removeProperty("font-size"));
    }
  }
  const slider = await example(page, "slider", "[data-slot=slider][data-orientation=horizontal]");
  assert.deepEqual(await slider.evaluate(el => [el, el.querySelector("[data-slot=slider-track]")!,
    el.querySelector("[data-slot=slider-thumb]")!].map(e => e.getBoundingClientRect().height)), [4, 4, 12]);
  await page.emulateMedia({ forcedColors: "active" });
  const thumb = slider.locator("[data-slot=slider-thumb]").first();
  await page.keyboard.press("Tab");
  await thumb.locator("input").focus();
  assert.equal(await thumb.evaluate(el => getComputedStyle(el).outlineStyle), "solid");
});

test("changing a provider accent updates both sides of an open dialog portal", async t => {
  const page = await open(t, "");
  await page.getByText("Try a nested palette and dialog").click();
  await page.getByRole("button", { name: "Open dialog" }).click();
  const expectAccent = (color: string) => page.waitForFunction(expected =>
    ["provider-primary", "provider-portal-primary"].every(id => {
      const button = document.querySelector(`[data-testid="${id}"]`);
      return button && getComputedStyle(button).backgroundColor === expected;
    }), color);
  await expectAccent("rgb(124, 49, 138)");
  const note = page.getByLabel("Note", { exact: true });
  await note.fill("Preserve my edit");
  assert.ok(await note.evaluate(el => !!el.closest("[data-apvee-section][data-base-ui-portal]")));
  await page.getByRole("dialog").getByRole("button", { name: "Change accent" }).click();
  await expectAccent("rgb(36, 99, 65)");
  await page.getByRole("dialog").getByRole("button", { name: "Switch direction" }).click();
  assert.equal(await note.evaluate(el => getComputedStyle(el).direction), "rtl");
  assert.equal(await note.inputValue(), "Preserve my edit");
  await page.keyboard.press("Escape");
  await page.getByRole("dialog").waitFor({ state: "hidden" });
  assert.ok(await page.getByRole("button", { name: "Open dialog" }).evaluate(el => el === document.activeElement));
});

test("the native project picker supports selection, clear, reopen and disabled controls", async t => {
  const page = await open(t, "");
  await page.getByText("Try a nested palette and dialog").click();
  const field = page.getByRole("combobox", { name: "Find a project" });
  await field.press("ArrowDown");
  await page.getByRole("option", { name: "Orders" }).click();
  assert.equal(await field.inputValue(), "Orders");
  await page.getByRole("button", { name: "Clear project" }).click();
  assert.equal(await field.inputValue(), "");
  await page.keyboard.press("Escape");
  const trigger = page.getByRole("button", { name: "Open projects" });
  await trigger.click();
  await page.getByRole("option", { name: "Orders" }).waitFor();
  await page.keyboard.press("Escape");
  await page.getByLabel("Disable project picker").check();
  assert.ok(await field.isDisabled());
  assert.ok(await trigger.isDisabled());
});

test("embedded roots own separate themes and remove their portal destinations on close", async t => {
  const page = await open(t, "");
  await page.locator(".playground").waitFor();
  const summary = page.getByText("Compare two independent roots", { exact: true });
  assert.equal(await summary.count(), 1);
  await summary.click();
  const teams = page.getByRole("button", { name: "Teams options" });
  const contrast = page.getByRole("button", { name: "High contrast options" });
  const token = (el: Element) => getComputedStyle(el).getPropertyValue("--colorBrandBackground").trim();
  assert.equal(await teams.evaluate(token), "#5b5fc7");
  assert.equal(await contrast.evaluate(token), "#ffffff");
  assert.equal(await page.locator("[data-apvee-section][data-base-ui-portal]").count(), 2);
  for (const trigger of [teams, contrast]) {
    await trigger.click();
    assert.equal(await page.getByRole("menu").evaluate(token), await trigger.evaluate(token));
    await page.keyboard.press("Escape");
    await page.getByRole("menu").waitFor({ state: "hidden" });
    assert.ok(await trigger.evaluate(el => el === document.activeElement));
  }
  await summary.click();
  await page.locator("[data-apvee-section][data-base-ui-portal]").first().waitFor({ state: "detached" });
  assert.equal(await page.locator("html").evaluate(token), "#0f6cbd");
});

test("nested token boundaries recompute child roles without changing the root", async t => {
  const page = await open(t, "");
  await page.locator('.playground.fluent').first().waitFor();
  await choosePalette(page, "web", true);
  const values = await page.evaluate(() => {
    const dark = document.body;
    const boundary = dark.appendChild(document.createElement("div"));
    boundary.dataset.tokenBoundary = "";
    boundary.style.setProperty("--fontSizeBase300", "17px");
    boundary.style.setProperty("--colorNeutralForeground1Hover", "#123456");
    const light = boundary.appendChild(document.createElement("div"));
    light.dataset.tokenBoundary = "";
    light.style.setProperty("--colorBrandBackground", "#0f6cbd");
    light.style.setProperty("--colorNeutralForeground1", "#242424");
    light.style.setProperty("--lineHeightBase300", "19px");
    return [dark, boundary, light].map(el => {
      el.style.backgroundColor = "var(--primary)";
      el.style.color = "var(--colorNeutralForeground1)";
      el.style.borderColor = "var(--colorNeutralForeground1Hover)";
      const style = getComputedStyle(el);
      return [style.backgroundColor, style.color, style.borderTopColor,
        style.getPropertyValue("--text-sm").trim(), style.getPropertyValue("--text-sm--line-height").trim()];
    });
  });
  assert.deepEqual(values, [
    ["rgb(17, 94, 163)", "rgb(255, 255, 255)", "rgb(255, 255, 255)", "14px", "20px"],
    ["rgb(17, 94, 163)", "rgb(255, 255, 255)", "rgb(18, 52, 86)", "17px", "20px"],
    ["rgb(15, 108, 189)", "rgb(36, 36, 36)", "rgb(18, 52, 86)", "17px", "19px"],
  ]);
});

test("Chat Settings aligns horizontal controls and keeps the responsive language row", async t => {
  const page = await open(t, "?component=dialog");
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.getByRole("button", { name: "Chat Settings", exact: true }).click();
  const dialog = page.getByRole("dialog", { name: "Chat Settings" });
  await dialog.waitFor();
  for (const width of [1573, 540, 520, 480]) {
    await page.setViewportSize({ width, height: 900 });
    const rows = await dialog.evaluate(async el => {
      await document.fonts.ready;
      await Promise.allSettled(el.getAnimations().map(a => a.finished));
      return Array.from(el.querySelectorAll("[data-slot=select-trigger]"), trigger => {
        const row = trigger.closest("[data-slot=field]")!;
        const box = trigger.getBoundingClientRect();
        const field = row.getBoundingClientRect();
        return { stacked: getComputedStyle(row).flexDirection === "column", end: field.right - box.right,
          start: box.left - field.left, width: box.width };
      });
    });
    assert.equal(rows.length, 4);
    for (const row of rows) {
      assert.ok(Math.abs(row.end) <= 1, JSON.stringify(rows));
      if (row.stacked) assert.ok(Math.abs(row.start) <= 1);
      else assert.ok(Math.abs(row.start - rows[0].start) <= 1 && row.width >= 125, JSON.stringify(rows));
    }
    // The @md field group needs 448px inside the dialog’s two 16px insets.
    assert.equal(rows[2].stacked, width !== 520 && width !== 540);
  }
});

test("Chat Settings keeps its controls inside the mobile viewport in both skins", async t => {
  const page = await open(t, "?component=dialog", { width: 320, height: 640 });
  for (const skin of ["Fluent Design", "Nova"]) {
    await page.locator("header.sticky").getByRole("radio", { name: skin }).check();
    const trigger = page.getByRole("button", { name: "Chat Settings", exact: true });
    await trigger.press("Enter");
    const dialog = page.getByRole("dialog", { name: "Chat Settings" });
    for (const width of [320, 390]) {
      await page.setViewportSize({ width, height: 640 });
      for (const size of [16, 20, 32]) {
        const bounds = await dialog.evaluate(async (el, size) => {
          document.documentElement.style.fontSize = size + "px";
          await document.fonts.ready;
          await Promise.allSettled(el.getAnimations().map(a => a.finished));
          const { left, right, top, bottom } = el.getBoundingClientRect();
          const triggers = el.querySelectorAll("[data-slot=select-trigger]");
          const inside = Array.from(triggers).every(trigger => {
            const field = trigger.closest("[data-slot=field]")!.getBoundingClientRect();
            const box = trigger.getBoundingClientRect();
            return box.left >= field.left - 1 && box.right <= field.right + 1;
          });
          return { left, right, top, bottom, overflow: el.scrollWidth - el.clientWidth, inside };
        }, size);
        assert.ok(bounds.left >= 0 && bounds.right <= width && bounds.top >= 0 && bounds.bottom <= 640 &&
          bounds.overflow <= 1 && bounds.inside, `${skin} at ${width}px, ${size}px root: ${JSON.stringify(bounds)}`);
      }
    }
    await page.evaluate(() => document.documentElement.style.removeProperty("font-size"));
    await page.keyboard.press("Escape");
    await dialog.waitFor({ state: "hidden" });
    assert.ok(await trigger.evaluate(el => el === document.activeElement));
  }
});

test("Chat Settings exposes a modal dialog to Chromium accessibility clients", async t => {
  const page = await open(t, "?component=dialog");
  await page.getByRole("button", { name: "Chat Settings", exact: true }).press("Enter");
  await page.getByRole("dialog", { name: "Chat Settings" }).waitFor();
  const client = await page.context().newCDPSession(page);
  const { nodes } = await client.send("Accessibility.getFullAXTree");
  const dialog = nodes.find(node => node.role?.value === "dialog" && node.name?.value === "Chat Settings");
  assert.equal(dialog?.properties?.find(p => p.name === "modal")?.value.value, true);
});

test("Chat Settings names the open listboxes and returns keyboard focus on Escape", async t => {
  const page = await open(t, "?component=dialog", { width: 390, height: 844 });
  await page.getByRole("button", { name: "Chat Settings", exact: true }).press("Enter");
  const dialog = page.getByRole("dialog", { name: "Chat Settings" });
  const client = await page.context().newCDPSession(page);
  for (const name of ["Theme", "Accent Color", "Spoken Language", "Voice"]) {
    const trigger = dialog.getByRole("combobox", { name, exact: true });
    await trigger.press("Enter");
    await page.getByRole("listbox").waitFor();
    const { nodes } = await client.send("Accessibility.getFullAXTree");
    assert.equal(nodes.find(node => node.role?.value === "listbox")?.name?.value, name);
    await page.keyboard.press("Escape");
    await page.getByRole("listbox").waitFor({ state: "hidden" });
    assert.ok(await trigger.evaluate(el => el === document.activeElement));
  }
  assert.equal(await dialog.getByRole("combobox", { name: "Settings section" }).count(), 1);
});

test("Field uses Fluent medium labels and captions only in the Fluent skin", async t => {
  const page = await open(t, "?component=field", { width: 1280, height: 960 });
  const measure = (suffix: string) => page.locator(`[id$="-${suffix}"]`).evaluate(control => {
    const root = control.closest("[data-slot=field]")!;
    const label = root.querySelector("[data-slot=field-label]")!;
    const caption = root.querySelector("[data-slot=field-description],[data-slot=field-error]")!;
    const type = (el: Element) => {
      const style = getComputedStyle(el);
      return [style.fontSize, style.lineHeight, style.fontWeight];
    };
    const children = Array.from(root.children, child => child.getBoundingClientRect());
    return {
      label: type(label), caption: type(caption), control: type(control),
      padding: getComputedStyle(control).paddingInlineStart,
      labelHeight: children[0].height,
      gaps: children.slice(1).map((child, i) => child.top - children[i].bottom),
    };
  });
  const header = page.locator("header.sticky");
  await header.getByRole("radio", { name: "Fluent Design" }).check();
  for (const suffix of ["input-required", "input-desc-first", "input-invalid", "textarea-invalid"]) {
    assert.deepEqual(await measure(suffix), {
      label: ["14px", "20px", "400"], caption: ["12px", "16px", "400"],
      control: ["14px", "20px", "400"], padding: "10px", labelHeight: 24, gaps: [2, 2],
    }, suffix);
  }
  await header.getByRole("radio", { name: "Nova" }).check();
  const nova = await measure("input-required");
  assert.deepEqual(nova.label, ["14px", "19.25px", "500"]);
  assert.deepEqual(nova.caption, ["14px", "21px", "400"]);
  assert.deepEqual(nova.gaps, [8, 8]);
  assert.equal(nova.padding, "10px");
});

test("Horizontal Fields keeps Favorite Fruit inside its available row", async t => {
  const page = await open(t, "?component=field", { width: 1280, height: 960 });
  await page.getByRole("slider", { name: "Screen Brightness" }).waitFor({ state: "attached" });
  const result = await page.locator('[id$="-horizontal-select"]').evaluate(async el => {
    await document.fonts.ready;
    const row = el.closest("[data-slot=field]")!;
    return [row.scrollWidth, row.clientWidth];
  });
  assert.ok(result[0] <= result[1] + 1, result.join(" / "));
});

test("Fluent dialog portals fit the viewport and preserve content at 200% text size", async t => {
  const page = await open(t, "");
  for (const name of ["dialog", "alert-dialog"]) {
    await page.setViewportSize({ width: 1280, height: 800 });
    const trigger = await example(page, name, `[data-slot=${name}-trigger]`);
    await trigger.click();
    const popup = page.locator(`[data-slot=${name}-content]:visible`).first();
    await popup.waitFor();
    await popup.evaluate(async el => { await Promise.allSettled(el.getAnimations().map(a => a.finished)); });
    assert.deepEqual(await popup.evaluate(el => [el.closest("html")?.classList.contains("fluent"),
      getComputedStyle(el).width, getComputedStyle(el).padding]), [true, "384px", name === "dialog" ? "16px" : "24px"]);
    await page.setViewportSize({ width: 320, height: 400 });
    await page.evaluate(() => { document.documentElement.style.fontSize = "200%"; });
    const layout = await popup.evaluate(async el => {
      await document.fonts.ready;
      await new Promise(requestAnimationFrame);
      await Promise.allSettled(el.getAnimations({ subtree: true }).map(animation => animation.finished));
      const box = el.getBoundingClientRect();
      return [el.scrollWidth, el.clientWidth, box.top, box.bottom, box.left, box.right, innerHeight, innerWidth];
    });
    const [content, available, top, bottom, left, right, height, width] = layout;
    assert.ok(content <= available && top >= 0 && bottom <= height && left >= 0 && right <= width, name + " " + layout);
    await page.keyboard.press("Escape");
    await popup.waitFor({ state: "hidden" });
  }
});

test("Fluent selection controls keep intrinsic widths and numeric insets with custom spacing", async t => {
  const page = await open(t, "");
  for (const [component, selector] of [
    ["select", "[data-slot=select-trigger].w-fit"],
    ["combobox", "[data-slot=input-group].w-auto:has(input[role=combobox])"],
  ]) {
    const trigger = await example(page, component, selector);
    const sizes = await trigger.evaluate(el => {
      const host = document.createElement("section");
      host.className = "fui-FluentProvider";
      host.style.cssText = "width:320px;--spacingHorizontalM:17px";
      const copy = el.cloneNode(true) as HTMLElement;
      host.append(copy);
      el.after(host);
      const min = getComputedStyle(copy).minWidth;
      const inset = getComputedStyle(copy.querySelector("input") ?? copy).paddingInlineStart;
      host.style.width = "220px";
      const narrow = copy.offsetWidth;
      copy.classList.remove("w-fit", "w-auto");
      copy.classList.add("w-16");
      const explicit = copy.offsetWidth;
      host.remove();
      return { min, narrow, explicit, inset };
    });
    assert.ok(sizes.narrow > 0 && sizes.narrow <= 220, component + " " + JSON.stringify(sizes));
    assert.deepEqual([sizes.min, sizes.explicit, sizes.inset], ["0px", 64, "10px"], component);
  }
});

for (const name of ["dialog", "sheet", "alert-dialog", "drawer"]) {
  test(`Fluent overlay actions remain reachable by pointer in ${name}`, async t => {
    const page = await open(t, "?component=" + name);
    await page.emulateMedia({ reducedMotion: "reduce" });
    const trigger = name === "drawer"
      ? page.getByRole("button", { name: "Footer", exact: true })
      : page.locator(`main [data-slot=example-content] [data-slot=${name}-trigger]`).first();
    await trigger.click();
    const footer = page.locator(`[data-slot=${name}-footer]`);
    await footer.waitFor();
    if (name === "dialog" || name === "sheet") {
      const popup = page.locator(`[data-slot=${name}-content]:not([data-starting-style])`);
      await popup.evaluate(async el => { await Promise.allSettled(el.getAnimations().map(a => a.finished)); });
      const close = popup.locator(`:scope > [data-slot=${name}-close]`);
      await close.hover();
      assert.ok(await close.evaluate(el => {
        const box = el.getBoundingClientRect();
        return el.contains(document.elementFromPoint(box.x + box.width / 2, box.y + box.height / 2));
      }), name + " close icon");
      assert.equal(await popup.getByRole("textbox").first().evaluate(el => getComputedStyle(el).cursor), "text");
    }
    const buttons = footer.getByRole("button");
    assert.equal(await buttons.count(), 2);
    for (const button of await buttons.all()) {
      await button.hover();
      assert.ok(await button.isEnabled());
      assert.ok(await button.evaluate(el => el.matches(":hover")));
    }
  });
}

test("Fluent menu accepts enabled actions and excludes disabled items", async t => {
  const page = await open(t, "?component=dropdown-menu");
  await page.locator("#example-basic [data-slot=dropdown-menu-trigger]").click();
  const item = page.getByRole("menuitem", { name: "Profile", exact: true });
  const disabled = page.getByRole("menuitem", { name: "API", exact: true });
  await item.hover();
  assert.notEqual(await disabled.evaluate(el => getComputedStyle(el).cursor), "pointer");
  assert.ok(await disabled.isDisabled());
  assert.ok(await item.isEnabled());
  await item.click();
  await item.waitFor({ state: "hidden" });
});

for (const name of ["dialog", "sheet"]) {
  test(`Fluent ${name} keeps the stock close icon clear of the title in either direction`, async t => {
    const page = await open(t, "");
    await page.emulateMedia({ reducedMotion: "reduce" });
    const first = await example(page, name, `[data-slot=${name}-trigger]`);
    const trigger = name === "dialog" ? page.getByRole("button", { name: "Chat Settings", exact: true }) : first;
    await trigger.click();
    const popup = page.locator(`[data-slot=${name}-content]:visible`).first();
    const close = popup.locator(`:scope > [data-slot=${name}-close]`);
    await close.waitFor();
    await popup.evaluate(async el => { await Promise.allSettled(el.getAnimations().map(a => a.finished)); });
    for (const dir of ["ltr", "rtl"]) {
      const result = await popup.evaluate((el, dir) => {
        el.setAttribute("dir", dir);
        const title = el.querySelector(":scope > [data-slot$='-header'] > [data-slot$='-title']")!;
        if (dir === "rtl") title.textContent = "عنوان طويل ".repeat(12);
        const box = title.getBoundingClientRect();
        const icon = el.querySelector(":scope > [data-slot$='-close'] svg")!.getBoundingClientRect();
        const button = el.querySelector(":scope > [data-slot$='-close']")!.getBoundingClientRect();
        return {
          width: Math.round(icon.width),
          centered: Math.abs(icon.top + icon.bottom - button.top - button.bottom) < 1,
          separate: dir === "rtl" ? icon.right <= box.left : icon.left >= box.right,
        };
      }, dir);
      assert.deepEqual(result, { width: 16, centered: true, separate: true }, name + " " + dir);
    }
    await close.click();
    await popup.waitFor({ state: "hidden" });
  });
}

for (const name of ["drawer", "sheet", "dialog"]) {
  test(`Fluent ${name} stacks direct and rendered footer buttons at full width`, async t => {
    const page = await open(t, "?component=" + name, { width: name === "dialog" ? 390 : 1573, height: 1489 });
    await page.emulateMedia({ reducedMotion: "reduce" });
    const trigger = name === "drawer"
      ? page.locator("#example-scrollable-content button").filter({ hasText: /^down$/i })
      : page.locator(`#example-with-form [data-slot=${name}-trigger]`);
    await trigger.click();
    const footer = page.locator(`[data-slot=${name}-footer]`);
    await footer.waitFor();
    const layout = await footer.evaluate(async el => {
      await Promise.allSettled(el.closest("[role=dialog]")?.getAnimations().map(a => a.finished) ?? []);
      const style = getComputedStyle(el);
      const width = el.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight);
      return {
        widths: Array.from(el.querySelectorAll(":scope > button"), button => button.getBoundingClientRect().width),
        width,
        padding: style.paddingInline,
        bodyPadding: getComputedStyle(el.previousElementSibling!).paddingInline,
      };
    });
    assert.deepEqual(layout.widths, [layout.width, layout.width]);
    if (name !== "dialog") assert.equal(layout.padding, layout.bodyPadding);
    if (name === "dialog") {
      await page.setViewportSize({ width: 1280, height: 900 });
      assert.equal(await footer.evaluate(el => getComputedStyle(el).flexDirection), "row");
      const save = footer.getByRole("button", { name: "Save changes" });
      const lines = await save.evaluate(async el => {
        await document.fonts.ready;
        const range = document.createRange();
        range.selectNodeContents(el);
        return new Set(Array.from(range.getClientRects(), rect => rect.top)).size;
      });
      assert.equal(lines, 1, "Save changes should fit on one line with room to spare");
    }
    const custom = await footer.evaluate(el => {
      // Mirror cn() merging py-1 with DrawerFooter's default pt-0.
      el.classList.remove("pt-0");
      el.classList.add("px-2", "py-1");
      const buttons = Array.from(el.querySelectorAll(":scope > button"), button => {
        button.classList.add("w-32", "pl-2", "pr-8");
        const style = getComputedStyle(button);
        return [style.width, style.paddingLeft, style.paddingRight];
      });
      return [getComputedStyle(el).padding, ...buttons];
    });
    assert.deepEqual(custom, ["4px 8px", ["128px", "8px", "32px"], ["128px", "8px", "32px"]]);
    await footer.locator(`[data-slot=${name}-close]`).click();
    await footer.waitFor({ state: "hidden" });
  });
}

test("Data Table exposes selection and action column names in both reading directions", async t => {
  const page = await open(t, "?component=data-table");
  await page.locator("#example-rtl table").waitFor();
  assert.deepEqual(await page.locator("#example-rtl tbody td").nth(2).evaluate(cell => {
    const { direction, textAlign } = getComputedStyle(cell);
    return [direction, textAlign];
  }), ["rtl", "start"]);
  const client = await page.context().newCDPSession(page);
  const { nodes } = await client.send("Accessibility.getFullAXTree");
  const headers = nodes.filter(node => node.role?.value === "columnheader").map(node => node.name?.value);
  assert.deepEqual(headers, [
    "Select all", "Status", "Email", "Amount", "Actions",
    "تحديد الكل", "الحالة", "البريد الإلكتروني", "المبلغ", "الإجراءات",
  ]);
});

test("Fluent table headers follow body densities and grow with content", async t => {
  const page = await open(t, "");
  const table = await example(page, "data-table", "table:has(th[aria-sort] > [data-slot=button])");
  for (const size of ["medium", "small", "extra-small"]) {
    const controls = page.getByRole("tablist", { name: "Table density" }).first();
    await controls.getByRole("tab", { name: new RegExp("^" + size.replace("-", " ") + "$", "i") }).click();
    const metrics = await table.evaluate(el => {
      const head = el.querySelector("thead tr")!;
      const sort = head.querySelector("th[aria-sort] > [data-slot=button]")!;
      const checkbox = head.querySelector<HTMLElement>("[data-slot=checkbox]")!;
      const withCheckbox = head.getBoundingClientRect().height;
      checkbox.style.display = "none";
      const plain = head.getBoundingClientRect().height;
      checkbox.style.removeProperty("display");
      return {
        withCheckbox, plain, button: sort.getBoundingClientRect().height,
        lineHeight: getComputedStyle(sort).lineHeight,
      };
    });
    // Collapsed row borders contribute up to one pixel.
    const expected = size === "medium" ? 32 : size === "small" ? 28 : 24;
    for (const height of [metrics.withCheckbox, metrics.plain]) assert.ok(height >= expected && height <= expected + 1, size);
    assert.equal(metrics.button, expected, size);
    assert.equal(metrics.lineHeight, size === "extra-small" ? "16px" : "20px", size);
  }
  const grown = await table.evaluate(el => {
    const sort = el.querySelector("th[aria-sort] > [data-slot=button]")!;
    sort.classList.replace("h-8", "h-auto");
    const content = document.createElement("span");
    content.style.height = "60px";
    sort.append(content);
    return [sort, sort.closest("tr")!].map(node => node.getBoundingClientRect().height);
  });
  assert.ok(grown.every(height => height >= 60));
});

test("Fluent sizes action icons by role and preserves consumer sizing", async t => {
  const page = await open(t, "");
  const sort = await example(page, "data-table", "th[aria-sort] > [data-slot=button]");
  for (let i = 0; i < 3; i++) {
    assert.equal(await sort.locator("svg").evaluate(el => getComputedStyle(el).width), "16px");
    await sort.click();
  }

  for (const [component, selector] of [
    ["button", "[data-slot=button].h-8"],
    ["alert", "[data-slot=alert]:has(> svg)"],
  ]) {
    const host = await example(page, component, selector);
    const sizes = await host.evaluate((el, component) => {
      const icon = document.createElementNS("http://www.w3.org/2000/svg", "svg");
      icon.setAttribute("width", "1em");
      icon.setAttribute("height", "1em");
      el.prepend(icon);
      const width = () => getComputedStyle(icon).width;
      const result = [width()];
      icon.classList.add("size-6");
      result.push(width());
      icon.classList.remove("size-6");
      icon.style.width = "18px";
      result.push(width());
      if (component === "button") {
        icon.style.removeProperty("width");
        const wrapper = document.createElement("span");
        el.prepend(wrapper);
        wrapper.append(icon);
        result.push(width());
      }
      return result;
    }, component);
    assert.deepEqual(sizes, component === "button" ? ["16px", "24px", "18px", "16px"] : ["20px", "24px", "18px"]);
  }
});

test("Fluent structural icons work without library-specific classes", async t => {
  const page = await open(t, "");
  const trigger = await example(page, "accordion", "[data-slot=accordion-trigger]:not([disabled])");
  // Base styles from an icon package must yield to Nova visibility utilities.
  await page.addStyleTag({ content: "@layer base { .external-icon { display: inline } }" });
  const arrows = trigger.locator("[data-slot=accordion-trigger-icon]");
  await arrows.evaluateAll(icons => icons.forEach(el => el.classList.add("external-icon")));
  for (let i = 0; i < 2; i++) {
    const expanded = await trigger.getAttribute("aria-expanded") === "true";
    assert.deepEqual(await arrows.evaluateAll(icons => icons.map(el => el.getBoundingClientRect().width)),
      expanded ? [0, 16] : [16, 0]);
    await trigger.click();
  }

  const separator = await example(page, "breadcrumb", "[data-slot=breadcrumb-separator] > svg");
  assert.deepEqual(await separator.evaluate(el => {
    el.removeAttribute("class");
    el.parentElement!.dir = "rtl";
    const css = getComputedStyle(el);
    return [css.width, css.scale];
  }), ["14px", "-1 1"]);

  const arrow = await example(page, "combobox", "[data-slot=input-group]:has(input[role=combobox]) [data-slot=input-group-addon] button:visible > svg.size-4");
  assert.equal(await arrow.evaluate(el => {
    el.setAttribute("class", "pointer-events-none size-4 text-muted-foreground");
    return getComputedStyle(el).width;
  }), "16px");
});

test("Fluent indicators fit their controls without reducing the click target", async t => {
  const page = await open(t, "");
  for (const [component, selector, width] of [
    ["checkbox", "[data-slot=checkbox][data-checked] [data-slot=checkbox-indicator] svg", "14px"],
    ["radio-group", "[data-slot=radio-group-indicator] > span", "8px"],
  ]) {
    const icon = await example(page, component, selector);
    assert.deepEqual(await icon.evaluate(el => [getComputedStyle(el).width,
      getComputedStyle(el.closest("[role=checkbox], [role=radio]")!).width]), [width, "16px"]);
  }

  const pick = await example(page, "date-picker", "[data-slot=popover-trigger]");
  await pick.click();
  const today = page.locator(".rdp-today button").first();
  assert.deepEqual(await today.evaluate(el => [getComputedStyle(el).fontSize, getComputedStyle(el).width,
    getComputedStyle(el, "::before").width]), ["14px", "28px", "20px"]);
});

test("Base SVG styles preserve hidden checks and the spinner remains an unfilled loading indicator", async t => {
  const page = await open(t, "");
  await example(page, "questionnaire", "[data-slot=questionnaire-choice]");
  await page.addStyleTag({ content: "@layer base { .external-icon { display: inline } }" });
  const choices = page.locator("main [data-slot=questionnaire-choice]");
  const states = await choices.evaluateAll(els => els.map(el => {
    const check = el.querySelector("[data-slot=questionnaire-choice-indicator-check]")!;
    check.classList.add("external-icon");
    return {
      expected: el.matches('[data-type=checkbox][data-checked]:not([data-checked="false"])'),
      visible: getComputedStyle(check).display !== "none",
    };
  }));
  assert.ok(states.some(s => s.expected));
  assert.deepEqual(states.filter(s => s.visible !== s.expected), []);

  const spinner = await example(page, "spinner", "svg[data-slot=spinner]");
  assert.equal(await spinner.evaluate(el => getComputedStyle(el).fill), "none");
  assert.equal(await spinner.getAttribute("role"), "status");
  assert.equal(await spinner.getAttribute("aria-label"), "Loading");
});

test("Fluent menu icons keep consumer sizes separate from the selection mark", async t => {
  const page = await open(t, "");
  await example(page, "dropdown-menu", "[data-slot=dropdown-menu-trigger]");
  await page.getByRole("button", { name: "Complex Menu", exact: true }).first().click();
  const item = page.locator("[data-slot=dropdown-menu-item] > svg").first();
  assert.deepEqual(await item.evaluate(el => {
    const width = getComputedStyle(el).width;
    el.classList.add("size-6");
    return [width, getComputedStyle(el).width];
  }), ["16px", "24px"]);
  const check = page.locator("[data-slot=dropdown-menu-checkbox-item-indicator] svg").first();
  assert.equal(await check.evaluate(el => getComputedStyle(el).width), "16px");
});

test("Fluent keeps the View plans arrow proportional to its small button", async t => {
  const page = await open(t, "?component=accordion");
  const arrow = page.getByRole("button", { name: "View plans" }).first().locator("svg");
  assert.deepEqual(await arrow.evaluate(el => [el.clientWidth, el.clientHeight]), [14, 14]);
});

test("Resizable uses the panel border and supports pointer and keyboard resizing", async t => {
  const page = await open(t, "?component=resizable");
  const handle = page.locator('[data-slot=resizable-handle]:has(> div)').first();
  const colors = () => handle.evaluate(el => [
    getComputedStyle(el.parentElement!).borderTopColor,
    getComputedStyle(el).backgroundColor,
    getComputedStyle(el.firstElementChild!).backgroundColor,
  ]);
  const [border, line, grip] = await colors();
  assert.deepEqual([line, grip], [border, border]);
  await handle.hover();
  const box = await handle.boundingBox();
  assert.ok(box);
  const vertical = await handle.getAttribute("aria-orientation") === "vertical";
  const position = async () => (await handle.boundingBox())![vertical ? "x" : "y"];
  const before = await position();
  await page.mouse.down();
  await page.mouse.move(box.x + box.width / 2 + (vertical ? 24 : 0), box.y + box.height / 2 + (vertical ? 0 : 24));
  await page.mouse.up();
  const after = await position();
  assert.ok(after > before);
  await handle.press(vertical ? "ArrowLeft" : "ArrowUp");
  assert.ok(await position() < after);
});

test("Toggle and Toggle Group keep label padding and center their icons", async t => {
  const page = await open(t, "?component=toggle");
  for (const [size, side, padding] of [["sm", 28, 10], ["default", 32, 10], ["lg", 36, 10]] as const) {
    const icon = page.getByRole("button", { name: `Toggle ${size} icon`, exact: true });
    const text = page.getByRole("button", { name: `Toggle ${size} icon text`, exact: true });
    assert.deepEqual(await icon.evaluate(el => {
      const { width, height, x } = el.getBoundingClientRect();
      const glyph = el.querySelector("svg")!.getBoundingClientRect();
      return [width >= height, height, Math.round(glyph.x + glyph.width / 2 - x - width / 2)];
    }), [true, side, 0]);
    assert.deepEqual(await text.evaluate(el => {
      const css = getComputedStyle(el);
      const glyph = el.querySelector("svg")!.getBoundingClientRect();
      const label = document.createRange();
      label.selectNodeContents(el.lastChild!);
      return [css.paddingInlineStart, css.paddingInlineEnd,
        Math.round(label.getBoundingClientRect().left - glyph.right)];
    }), [padding + "px", padding + "px", 4]);
  }
  await page.goto(server.resolvedUrls!.local[0] + "?component=toggle-group");
  const star = page.locator('[data-slot=toggle-group-item][aria-label="Toggle star"]').first();
  assert.equal(await star.evaluate(el => getComputedStyle(el).paddingInline), "10px");
});

test("Button and Toggle application icons match Nova across sizes", async t => {
  const page = await open(t, "?component=toggle");
  const header = page.locator("header.sticky");
  const measure = async (skin: string) => {
    await header.getByRole("radio", { name: skin, exact: true }).click();
    const sizes = [];
    for (const size of [7, 8, 9]) {
      for (const selector of [`[data-slot=button].h-${size}`, `[data-slot=button].size-${size}`, `[data-slot=toggle].h-${size}`]) {
        const icon = page.locator(`main [data-slot=example-content] ${selector} > svg:not([class*="size-"])`).first();
        sizes.push(await icon.evaluate(el => [el.clientWidth, el.clientHeight]));
      }
    }
    return sizes;
  };
  const nova = await measure("Nova");
  assert.ok(nova.every(([width, height]) => width > 0 && width === height));
  assert.deepEqual(await measure("Fluent Design"), nova);
});

test("horizontal pagination fields keep compact labels on one line and distribute free space", async t => {
  const page = await open(t, "?component=pagination", { width: 1573, height: 1489 });
  const compact = page.locator('label[for="select-rows-per-page"]');
  const full = page.locator('label[for$="-demo-pagination-size"]');
  await compact.waitFor();
  await full.waitFor();
  await page.evaluate(() => document.fonts.ready);
  assert.equal(await compact.evaluate(el => Math.round(el.clientHeight / parseFloat(getComputedStyle(el).lineHeight))), 1);
  assert.equal(await page.locator("#select-rows-per-page").evaluate(el => el.getBoundingClientRect().width), 80);
  assert.equal(await full.evaluate(el => getComputedStyle(el).flexBasis), "auto");
});

test("Carousel previews fit their panes and keep Previous reachable after Next", async t => {
  const page = await open(t, "?component=carousel");
  for (const skin of ["Fluent Design", "Nova"]) {
    await page.locator("header.sticky").getByRole("radio", { name: skin }).check();
    for (const width of [390, 768, 320]) {
      await page.setViewportSize({ width, height: 844 });
      for (const id of ["plugin", "rtl"]) {
        const demo = page.locator("#example-" + id);
        const next = demo.getByRole("button", { name: "Next slide" });
        const previous = demo.getByRole("button", { name: "Previous slide" });
        await next.hover();
        await next.press("Enter");
        assert.ok(await previous.isEnabled());
        assert.ok(await previous.evaluate(el => {
          const box = el.getBoundingClientRect();
          return el.contains(document.elementFromPoint(box.x + box.width / 2, box.y + box.height / 2));
        }), `${skin} ${id} Previous at ${width}px`);
        await previous.press("Enter");
        assert.ok(await previous.isDisabled());
      }
      const clipped = await page.locator("[data-slot=carousel]").evaluateAll(carousels => carousels.flatMap(el => {
        const pane = el.closest("[data-slot=example-content]")!;
        const { left, right } = pane.getBoundingClientRect();
        const outside = Array.from(el.querySelectorAll("button")).some(button => {
          const box = button.getBoundingClientRect();
          return box.width && (box.left < left - 1 || box.right > right + 1);
        });
        return outside || pane.scrollWidth > pane.clientWidth + 1 ? [pane.parentElement!.id] : [];
      }));
      assert.deepEqual(clipped, [], `${skin} ${width}px`);
    }
  }
});

test("Fluent keeps structural carousel and pagination arrows at Nova size", async t => {
  const page = await open(t, "");
  for (const [component, selector] of [
    ["carousel", "[data-slot=carousel-next] > svg"],
    ["pagination", "[data-slot=pagination-link] > svg[data-icon]"],
  ]) {
    const arrow = await example(page, component, selector);
    assert.deepEqual(await arrow.evaluate(el => [el.clientWidth, el.clientHeight]), [16, 16], component);
  }
});

test("Fluent keeps Codespaces actions compact in the Gallery", async t => {
  const page = await open(t, "?view=gallery");
  const card = page.locator('[data-slot=card]').filter({ hasText: "Your workspaces in the cloud" }).first();
  await card.locator('[data-slot=dropdown-menu-trigger]').first().click();
  const items = page.getByRole("menuitem").locator(":scope > svg");
  await items.first().waitFor();
  assert.deepEqual(await items.evaluateAll(icons => icons.map(el => el.clientWidth)), Array(6).fill(16));
});

test("Fluent search text clears both inline add-ons", async t => {
  const page = await open(t, "?component=empty");
  const input = page.getByPlaceholder("Try searching for pages...").first();
  await input.fill("Search for a page with a long title");
  for (const dir of ["ltr", "rtl"]) {
    const padding = await input.evaluate((el, dir) => {
      el.parentElement!.dir = dir;
      const css = getComputedStyle(el);
      return [css.paddingInlineStart, css.paddingInlineEnd];
    }, dir);
    assert.deepEqual(padding, ["6px", "6px"], dir);
  }
});

test("Fluent leaves inline add-ons and Command search at Nova size", async t => {
  const page = await open(t, "");
  for (const component of ["input-group", "command"]) {
    const icon = await example(page, component, "[data-slot=input-group-addon][data-align^=inline] > svg");
    assert.equal(await icon.evaluate(el => el.clientWidth), 16, component);
  }
});

test("Fluent tab selection swaps colors and keeps medium labels in place", async t => {
  const page = await open(t, "?component=tabs");
  await page.locator("#example-basic [role=tab]").first().waitFor();
  await page.evaluate(() => document.fonts.ready);
  for (const selector of [
    "#example-basic [role=tablist]",
    "#example-variants-alignment [data-variant=default]",
    "#example-variants-alignment [data-variant=line]",
  ]) {
    const list = page.locator(selector).first();
    const tabs = list.getByRole("tab");
    const snapshot = () => tabs.evaluateAll(nodes => nodes.map(node => {
      const { x, width } = node.getBoundingClientRect();
      const style = getComputedStyle(node);
      return { x, width, weight: style.fontWeight };
    }));
    const colors = () => tabs.evaluateAll(nodes => nodes.map(node => getComputedStyle(node).color));
    const before = await snapshot();
    const [active, inactive] = await colors();
    assert.notEqual(active, inactive);
    await tabs.nth(1).click();
    await page.mouse.move(0, 0);
    const transitions = await list.evaluate(async el => {
      const animations = el.getAnimations({ subtree: true });
      const properties = animations.flatMap(a => a instanceof CSSTransition ? [a.transitionProperty] : []);
      await Promise.allSettled(animations.map(a => a.finished));
      return properties;
    });
    assert.ok(!transitions.includes("font-weight"));
    assert.equal(await tabs.nth(1).getAttribute("aria-selected"), "true");
    assert.deepEqual(await colors(), [inactive, active], selector);
    assert.deepEqual(await snapshot(), before, selector);
    for (const tab of before) {
      assert.equal(tab.weight, "500");
    }
  }
});

test("Fluent line tabs keep Nova's application icon size", async t => {
  const page = await open(t, "");
  const tab = await example(page, "tabs", "[data-slot=tabs-list][data-variant=line] [data-slot=tabs-trigger]");
  assert.equal(await tab.evaluate(el => {
    const icon = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    el.prepend(icon);
    return icon.clientWidth;
  }), 16);
});

// Resolve system colors in the same browser palette as the control.
async function forcedPalette(page: import("playwright").Page, colorScheme: "light" | "dark") {
  await page.emulateMedia({ forcedColors: "active", colorScheme, reducedMotion: "reduce" });
  return page.evaluate(() => {
    const probe = document.body.appendChild(document.createElement("span"));
    probe.style.forcedColorAdjust = "none";
    const color = (value: string) => {
      probe.style.backgroundColor = value;
      return getComputedStyle(probe).backgroundColor;
    };
    const palette = { ink: color("ButtonText"), disabled: color("GrayText"),
      highlight: color("Highlight"), surface: color("Canvas"), text: color("CanvasText") };
    probe.remove();
    return palette;
  });
}

test("forced colors preserve mixed checkboxes in fields and sortable tables", async t => {
  const page = await open(t, "");
  for (const component of ["checkbox", "data-table"]) {
    await example(page, component, "[data-slot=checkbox]");
    if (component === "data-table") await page.getByRole("checkbox", { name: "Select row", exact: true }).first().click();
    const mixed = page.locator("main [data-slot=checkbox][aria-checked=mixed]").first();
    await mixed.waitFor();
    for (const scheme of ["light", "dark"] as const) {
      const palette = await forcedPalette(page, scheme);
      const colors = await mixed.evaluate(el => {
        const marker = (root: Element) => getComputedStyle(root.querySelector("[data-slot=checkbox-indicator]")!).backgroundColor;
        const copy = el.cloneNode(true) as HTMLElement;
        copy.setAttribute("aria-disabled", "true");
        el.after(copy);
        const result = [marker(el), marker(copy)];
        copy.remove();
        return result;
      });
      assert.deepEqual(colors, [palette.ink, palette.disabled], component + " " + scheme);
    }
    await mixed.focus();
    await page.keyboard.press("Space");
    await page.locator("main [data-slot=checkbox][aria-checked=mixed]").first().waitFor({ state: "hidden" });
  }
});

test("forced colors keep selection marks, slider rails and scroll thumbs visible", async t => {
  const page = await open(t, "");
  for (const [component, selector, color] of [
    ["scroll-area", "[data-slot=scroll-area-thumb]", "text"],
    ["slider", "[data-slot=slider-track]", "disabled"],
    ["radio-group", "[data-slot=radio-group-item][data-checked]:not([data-disabled]) [data-slot=radio-group-indicator] > span", "highlight"],
    ["questionnaire", "[data-slot=questionnaire-choice][data-checked]:not([data-disabled]) [data-slot=questionnaire-choice-indicator-dot]:visible", "highlight"],
    ["switch", "[data-slot=switch][data-checked]:not([data-disabled]) > [data-slot=switch-thumb]", "surface"],
    ["switch", "[data-slot=switch][data-unchecked]:not([data-disabled]) > [data-slot=switch-thumb]", "text"],
    ["switch", "[data-slot=switch][data-disabled] > [data-slot=switch-thumb]", "disabled"],
  ] as const) {
    const indicator = await example(page, component, selector);
    for (const scheme of ["light", "dark"] as const) {
      const palette = await forcedPalette(page, scheme);
      assert.equal(await indicator.evaluate(el => getComputedStyle(el).backgroundColor), palette[color], selector);
    }
  }
});

test("forced colors distinguish pressed toggles and selected tabs", async t => {
  const page = await open(t, "");
  for (const [component, selector] of [
    ["toggle", "[data-slot=toggle][aria-pressed=true]"],
    ["toggle-group", "[data-slot=toggle-group-item][aria-pressed=true]"],
    ["tabs", "[data-slot=tabs-list][data-variant=default] > [data-slot=tabs-trigger][data-active]"],
  ]) {
    const item = await example(page, component, selector);
    for (const scheme of ["light", "dark"] as const) {
      const palette = await forcedPalette(page, scheme);
      assert.equal(await item.evaluate(async el => {
        await Promise.allSettled(el.getAnimations().map(animation => animation.finished));
        return getComputedStyle(el).backgroundColor;
      }), palette.highlight, component);
    }
  }
});

test("forced colors retain separators, loading placeholders and menu edges", async t => {
  const page = await open(t, "");
  const palette = await forcedPalette(page, "dark");
  for (const component of ["separator", "skeleton"]) {
    const target = await example(page, component, `[data-slot=${component}]`);
    assert.equal(await target.evaluate(el => getComputedStyle(el).backgroundColor), palette.text, component);
  }
  const marker = await example(page, "marker", "[data-slot=marker][data-variant=separator]");
  assert.equal(await marker.evaluate(el => getComputedStyle(el, "::before").backgroundColor), palette.text);
  await example(page, "dropdown-menu", "[data-slot=dropdown-menu-trigger]");
  await page.getByRole("button", { name: "Complex Menu", exact: true }).first().click();
  const popup = page.locator("[data-slot=dropdown-menu-content]").first();
  assert.equal(await popup.evaluate(el => getComputedStyle(el).borderTopWidth), "1px");
  assert.equal(await popup.locator("[data-slot=dropdown-menu-separator]").first()
    .evaluate(el => getComputedStyle(el).backgroundColor), palette.text);
});

test("Fluent typography maps Tailwind sizes inside token boundaries and respects explicit leading", async t => {
  const page = await open(t, "?component=typography");
  const demo = page.locator("#example-demo [data-slot=example-content]").first();
  const metrics = () => demo.evaluate(root => {
    const group = document.createElement("section");
    group.innerHTML = `
      <h2 class="text-2xl font-semibold">Heading</h2>
      <span class="text-xs font-semibold">Caption</span>
      <p class="text-base font-normal">Body</p>
      <h2 class="text-sm font-normal leading-7">Override</h2>`;
    root.append(group);
    const read = () => [...group.children].map(node => {
      const css = getComputedStyle(node);
      return [css.fontSize, css.lineHeight, css.fontWeight].join("/");
    });
    const initial = read();
    group.setAttribute("data-token-boundary", "");
    group.style.setProperty("--fontSizeHero700", "31px");
    group.style.setProperty("--lineHeightBase300", "21px");
    const local = read();
    group.remove();
    return { initial, local };
  });
  const fluent = await metrics();
  assert.deepEqual(fluent.initial, ["28px/36px/600", "12px/16px/600", "16px/22px/400", "14px/28px/400"]);
  assert.deepEqual(fluent.local, ["31px/36px/600", ...fluent.initial.slice(1)]);
  await page.locator("header.sticky").getByRole("radio", { name: "Nova" }).check();
  const nova = await metrics();
  assert.deepEqual(nova.local, nova.initial);
  assert.equal(nova.initial[0], "24px/32px/600");
});

test("Composed actions and structural text keep Nova utility sizing under Fluent", async t => {
  const page = await open(t, "");
  for (const [component, selector] of [
    ["dialog", "[data-slot=dialog-trigger].h-8"],
    ["popover", "[data-slot=popover-trigger].h-7"],
    ["progress", "[data-slot=progress-label]"],
    ["empty", "[data-slot=empty-title]"],
    ["item", "[data-slot=item][data-size=xs] [data-slot=item-description]"],
    ["attachment", "[data-slot=attachment].text-xs [data-slot=attachment-title]"],
    ["card", "[data-slot=card][data-size=sm] [data-slot=card-title]"],
    ["questionnaire", "[data-slot=questionnaire-title]"],
  ]) {
    const el = await example(page, component, selector);
    const measure = () => el.evaluate(node => {
      const css = getComputedStyle(node);
      return [css.fontSize, css.lineHeight, css.fontWeight];
    });
    const header = page.locator("header.sticky");
    await header.getByRole("radio", { name: "Nova" }).check();
    const nova = await measure();
    await header.getByRole("radio", { name: "Fluent Design" }).check();
    assert.deepEqual(await measure(), nova, component);
  }
});

test("Office orange keeps selection ink and updates button and slider hover and press", async t => {
  const page = await open(t, "");
  for (const [component, selector, ink, token] of [
    ["button", "[data-slot=button].bg-primary", "", "--colorBrandBackground"],
    ["progress", "[data-slot=slider]", "[data-slot=slider-range]", "--colorCompoundBrandBackground"],
    ["radio-group", "[data-slot=radio-group-item][data-checked]", "", "--colorBrandBackground"],
    ["questionnaire", "[data-slot=questionnaire-choice][data-type=checkbox]", "[data-slot=questionnaire-choice-indicator]", "--colorBrandBackground"],
  ]) {
    if (component === "questionnaire") {
      const next = await example(page, component, "[data-slot=questionnaire-next]");
      const form = next.locator("xpath=ancestor::*[@data-slot='questionnaire']");
      await form.locator("[data-slot=questionnaire-choice-input]").first().click();
      await next.click();
    }
    const target = component === "questionnaire"
      ? page.locator("main " + selector + ":visible").first()
      : await example(page, component, selector);
    if (component === "questionnaire") await target.locator("input").check();
    await page.addStyleTag({ content: "* { transition: none !important }" });
    for (const dark of [false, true]) {
      await choosePalette(page, "office", dark);
      await target.hover();
      for (const state of ["Hover", "Pressed"]) {
        if (state === "Pressed") await page.mouse.down();
        const indicator = ink ? target.locator(ink).first() : target;
        const [actual, expected] = await indicator.evaluate((el, name) => {
          const css = getComputedStyle(el);
          const probe = document.createElement("span");
          probe.style.color = css.getPropertyValue(name);
          document.body.append(probe);
          const expected = getComputedStyle(probe).color;
          probe.remove();
          return [css.backgroundColor, expected];
        }, component === "button" || component === "progress" ? token + state : token);
        assert.equal(actual, expected, component + " " + state + " dark=" + dark);
      }
      await page.mouse.move(1, 1);
      await page.mouse.up();
    }
  }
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
    const code = readFileSync(new URL("../src/demos/" + source + ".tsx", import.meta.url), "utf8");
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

test("Toggle preserves keyboard state and its example actions keep contrast across palettes", async t => {
  const page = await open(t, "?component=toggle");
  const basic = page.locator("#example-basic");
  const toggle = basic.getByRole("button", { name: "Toggle italic" });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await basic.getByRole("button", { name: "Toggle bold" }).press("Tab");
  assert.ok(await toggle.evaluate(el => el.matches(":focus-visible")));
  await page.keyboard.press("Space");
  assert.equal(await toggle.getAttribute("aria-pressed"), "true");
  assert.ok(await page.getByRole("button", { name: "Toggle disabled", exact: true }).isDisabled());
  await page.emulateMedia({ forcedColors: "active" });
  assert.deepEqual(await toggle.evaluate(el => {
    const css = getComputedStyle(el);
    return [css.outlineStyle, css.outlineWidth];
  }), ["solid", "2px"]);
  await page.emulateMedia({ forcedColors: "none" });
  for (const dark of [true, false]) {
    for (const accent of ["teams", "office", "web"] as const) {
      await choosePalette(page, accent, dark);
      await basic.evaluate(async el => {
        await Promise.allSettled(el.getAnimations({ subtree: true }).map(animation => animation.finished));
      });
      for (const sample of await basic.getByRole("button").all()) {
        const ratio = await sample.evaluate(contrast, false);
        assert.ok(ratio >= 4.5, [await sample.getAttribute("aria-label"), accent, dark, ratio].join(" "));
      }
    }
  }
  await page.locator("header.sticky").getByRole("radio", { name: "Nova" }).check();
  assert.equal(await toggle.getAttribute("aria-pressed"), "true");
  await toggle.press("Enter");
  assert.equal(await toggle.getAttribute("aria-pressed"), "false");
});

test("keyboard reset restores the default name and retains focus in both skins", async t => {
  const page = await open(t, "");
  const guide = page.locator("#interaction-states");
  const input = guide.getByLabel("Project name");
  const reset = guide.getByRole("button", { name: "Reset" });
  for (const skin of ["Fluent Design", "Nova"]) {
    await page.locator("header.sticky").getByRole("radio", { name: skin, exact: true }).check();
    await input.fill("Review");
    await input.press("Tab");
    assert.ok(await reset.evaluate(el => el === document.activeElement));
    await page.keyboard.press("Enter");
    assert.equal(await input.inputValue(), "Design review");
    assert.ok(await reset.evaluate(el => el.matches(":focus-visible")), skin);
  }
});

test("Tab from the outline trigger gives the transcript a visible inset ring", async t => {
  const page = await open(t, "");
  await page.getByText("Try the transcript outline", { exact: true }).click();
  const trigger = page.getByRole("button", { name: "Open transcript outline" });
  const viewport = page.locator('[data-slot="message-scroller-viewport"][aria-label="Incident handoff"]');
  const header = page.locator("header.sticky");
  for (const skin of ["Fluent Design", "Nova"]) {
    await header.getByRole("radio", { name: skin, exact: true }).check();
    for (const mode of ["Light", "Dark"]) {
      await header.getByRole("radio", { name: mode, exact: true }).check();
      for (const forcedColors of ["none", "active"] as const) {
        await page.emulateMedia({ forcedColors });
        await trigger.press("Tab");
        const label = [skin, mode, forcedColors].join(" ");
        assert.deepEqual(await viewport.evaluate(el => {
          const css = getComputedStyle(el);
          return [el.matches(":focus-visible"), css.outlineWidth, css.outlineOffset, css.outlineStyle];
        }), [true, "2px", "-2px", "solid"], label);
        const ratio = await viewport.evaluate(contrast, "outline" as const);
        assert.ok(ratio >= 3, label + " " + ratio);
      }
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

test("message status text keeps the adjacent action and distinguishes warning from error", async t => {
  const page = await open(t, "?component=message");
  const colors = new Set<string>();
  for (const [action, label] of [
    ["Regenerate", "Needs action"],
    ["Retry", "Failed to send"],
  ]) {
    const row = page.locator('[data-slot=message-footer]').filter({ hasText: action }).filter({ hasText: label });
    const text = row.getByText(label, { exact: true });
    colors.add(await text.evaluate(el => getComputedStyle(el).color));
    assert.ok(await text.evaluate(contrast, false) >= 4.5);
    assert.ok(await row.getByRole("button", { name: action }).isEnabled());
  }
  assert.equal(colors.size, 2);
  assert.equal(await page.getByText("Needs action", { exact: true }).count(), 1);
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

test("Fluent Table headers align to start regardless of language and respect explicit alignment", async t => {
  const page = await open(t, "?component=table");
  const header = page.locator("th[data-slot=table-head].text-left").first();
  for (const dir of ["rtl", "ltr"]) {
    for (const lang of ["en", "ar"]) {
      const alignment = await header.evaluate((el, { dir, lang }) => {
        const row = el.parentElement!;
        row.dir = dir;
        row.lang = lang;
        const measure = (name: string) => {
          const probe = el.cloneNode(false) as HTMLElement;
          probe.classList.replace("text-left", name);
          row.append(probe);
          const value = getComputedStyle(probe).textAlign;
          probe.remove();
          return value;
        };
        return [getComputedStyle(el).direction, getComputedStyle(el).textAlign,
          measure("text-right"), measure("text-center"), measure("text-end")];
      }, { dir, lang });
      assert.deepEqual(alignment, [dir, "start", "right", "center", "end"], dir + " " + lang);
    }
  }
});

test("Fluent Table selection is local to each row and preserves Nova expansion", async t => {
  const page = await open(t, "?component=table");
  await page.addStyleTag({ content: "* { transition: none !important }" });
  const rows = await page.locator("tbody tr[data-slot=table-row]").first().evaluate(row => {
    const cell = row.querySelector("td")!;
    const child = row.cloneNode(false) as HTMLElement;
    child.innerHTML = '<td><div><span><button aria-expanded="false">Details</button></span></div></td>';
    const nested = document.createElement("table");
    nested.createTBody().append(child);
    cell.append(nested);
    const fill = () => [getComputedStyle(row).backgroundColor, getComputedStyle(child).backgroundColor];
    const initial = fill();
    child.dataset.state = "selected";
    const selected = fill();
    row.dataset.state = "selected";
    const both = fill();
    delete child.dataset.state;
    const parent = fill();
    delete row.dataset.state;
    child.querySelector("button")!.setAttribute("aria-expanded", "true");
    return { initial, selected, both, parent, expanded: fill() };
  });
  assert.notEqual(rows.selected[1], rows.initial[1]);
  assert.equal(rows.selected[0], rows.initial[0]);
  assert.deepEqual(rows.both, [rows.selected[1], rows.selected[1]]);
  assert.deepEqual(rows.parent, [rows.selected[1], rows.initial[1]]);
  // Nova's has-aria-expanded utility also matches the enclosing row.
  assert.notEqual(rows.expanded[1], rows.initial[1]);
  assert.equal(rows.expanded[0], rows.expanded[1]);
});

test("Table body density and card styling stay local in both directions", async t => {
  const page = await open(t, "?component=data-table");
  await page.addStyleTag({ content: "* { transition: none !important }" });
  await page.locator("header.sticky").getByRole("radio", { name: "Dark" }).check();
  for (const [id, direction, success] of [["demo", "ltr", "success"], ["rtl", "rtl", "ناجح"]]) {
    const block = page.locator("#example-" + id);
    const table = block.locator("table").first();
    const label = table.getByText(success, { exact: true }).first();
    assert.equal(await label.textContent(), success);
    assert.equal(await label.evaluate(el => getComputedStyle(el).direction), direction);
    await block.getByRole("button", { name: id === "demo" ? "Next" : "التالي", exact: true }).click();
    const failed = table.getByText(id === "demo" ? "failed" : "فشل", { exact: true });
    assert.equal(await failed.count(), 1);
    assert.ok(await failed.evaluate(contrast, false) >= 4.5);
    await block.getByRole("button", { name: id === "demo" ? "Previous" : "السابق", exact: true }).click();
    const row = table.locator("tbody tr").first();
    await row.hover();
    assert.ok(await label.evaluate(contrast, false) >= 4.5);
    await row.getByRole("checkbox").click();
    assert.ok(await label.evaluate(contrast, false) >= 4.5);
    await table.evaluate(el => {
      const nested = document.createElement("div");
      nested.dataset.slot = "table-container";
      nested.innerHTML = '<table data-slot="table"><tbody><tr><td data-slot="table-cell">Nested</td></tr></tbody></table>';
      el.querySelector("tbody tr:last-child td:last-child")!.append(nested);
    });
    for (const card of [true, false]) {
      await block.getByRole("switch", { name: "Card" }).click();
      for (const [name, radius, minimum, head] of [["Small", 8, 35, 28], ["Extra small", 4, 24, 24], ["Medium", 12, 45, 32]] as const) {
        await block.getByRole("tab", { name, exact: true }).click();
        const metrics = await table.evaluate(el => {
          const container = getComputedStyle(el.parentElement!);
          const nested = el.querySelector("table")!;
          const cell = getComputedStyle(el.querySelector("tbody tr:first-child > td")!);
          return {
            radius: container.borderRadius, hasFill: container.backgroundColor !== "rgba(0, 0, 0, 0)",
            header: el.querySelector("thead tr")!.getBoundingClientRect().height,
            padding: cell.paddingBlock, height: parseFloat(cell.height),
            nestedHeight: getComputedStyle(nested.querySelector("td")!).height,
            nestedRadius: getComputedStyle(nested.parentElement!).borderRadius,
          };
        });
        const { header, height, ...appearance } = metrics;
        assert.ok(header >= head && header <= head + 1, id + " " + name + " header " + header);
        assert.ok(height >= minimum && height <= minimum + 1, id + " " + name + " " + height);
        assert.deepEqual(appearance, {
          radius: card ? radius + "px" : "0px", hasFill: card, padding: "0px",
          nestedHeight: "45px", nestedRadius: "0px",
        }, id + " " + name);
      }
    }
    assert.doesNotMatch(await table.getAttribute("class") ?? "", /fluent-table/);
  }
});

test("Outline Card links and native selection labels give visible feedback", async t => {
  const page = await open(t, "?component=card");
  const cards = page.locator('[data-slot="card"].fluent-card-outline');
  const link = page.getByRole("link", { name: "Go to the Outline example" }).locator('[data-slot="card"]');
  const selectable = cards.filter({ has: page.locator("input:enabled") });
  const disabled = cards.filter({ has: page.locator("input:disabled") });
  const stroke = (card: typeof cards) => card.evaluate(el => getComputedStyle(el, "::after").borderColor);
  const rest = await stroke(link);
  await link.hover();
  const hover = await stroke(link);
  assert.notEqual(hover, rest);
  await page.mouse.down();
  assert.notEqual(await stroke(link), hover);
  await page.mouse.move(0, 0);
  await page.mouse.up();
  await selectable.click();
  assert.equal(await selectable.getByRole("checkbox").isChecked(), true);
  const selected = await stroke(selectable);
  assert.notEqual(selected, rest);
  assert.notEqual(selected, hover);
  const inactive = await stroke(disabled);
  await disabled.hover();
  assert.equal(await stroke(disabled), inactive);
  assert.equal(await stroke(selectable), selected);
});

test("nested Alert intents retain their own colors and readable text", async t => {
  const page = await open(t, "?component=alert");
  const block = page.locator("#fluent-intents");
  const alerts = block.locator("[data-slot=alert]");
  await alerts.first().waitFor();
  assert.equal(await block.getByRole("status").count(), 1);
  assert.equal(await block.getByRole("alert").count(), 3);
  for (const dark of [false, true]) {
    await choosePalette(page, "web", dark);
    const colors = await alerts.evaluateAll(nodes => {
      const read = (node: Element) => [
        getComputedStyle(node).backgroundColor, getComputedStyle(node).borderColor,
        getComputedStyle(node.querySelector("svg")!).color,
        getComputedStyle(node.querySelector("[data-slot=alert-description]")!).color,
      ];
      const warning = nodes[2];
      return nodes.map(node => {
        const original = read(node);
        const probe = warning.appendChild(node.cloneNode(true) as HTMLElement);
        probe.dataset.intent = "error";
        const nested = read(probe);
        probe.remove();
        return { original, nested };
      });
    });
    for (const { original, nested } of colors) assert.deepEqual(nested, original);
    assert.equal(new Set(colors.map(pair => pair.original[0])).size, 4);
    for (const description of await block.locator("[data-slot=alert-description]").all()) {
      assert.ok(await description.evaluate(contrast, false) >= 4.5);
    }
  }
});

test("retired skin markers cannot activate Fluent or override a live provider", async t => {
  const page = await open(t, "");
  const header = page.locator("header.sticky");
  const reset = page.locator("#interaction-states button[type=reset]");
  for (const skin of ["Nova", "Fluent Design"]) {
    await header.getByRole("radio", { name: skin }).check();
    for (const mode of ["Light", "Dark"]) {
      await header.getByRole("radio", { name: mode, exact: true }).check();
      const { baseline, stale } = await reset.evaluate(el => {
        const host = document.body.appendChild(document.createElement("section"));
        const button = host.appendChild(el.cloneNode(true)) as HTMLButtonElement;
        button.style.transition = "none";
        const read = () => {
          const css = getComputedStyle(button);
          return [css.getPropertyValue("--colorBrandBackground").trim(), css.backgroundColor, css.color];
        };
        const baseline = read();
        const stale = ["nova", "fluent", "fluent-dark"].map(value => {
          host.dataset.skin = value;
          return read();
        });
        host.removeAttribute("data-skin");
        for (const name of ["fluent-dark", "fluent-type-title-1"]) {
          host.className = name;
          stale.push(read());
        }
        host.remove();
        return { baseline, stale };
      });
      for (const actual of stale) assert.deepEqual(actual, baseline);
      if (skin === "Nova") assert.equal(baseline[0], "");
      else assert.equal(baseline[1], mode === "Light" ? "rgb(15, 108, 189)" : "rgb(17, 94, 163)");
    }
  }
});

test("field classes reach the painted frame", async t => {
  const page = await open(t, "");
  for (const [component, slot, control] of [
    ["native-select", "native-select-wrapper", "select"],
    ["combobox", "input-group", "input"],
  ]) {
    const frame = await example(page, component, `section[aria-label="Filled darker"] [data-slot=${slot}]`);
    const id = await frame.locator(control).first().getAttribute("id");
    assert.ok(id);
    const field = page.locator("#" + id);
    assert.ok(await page.locator(`label[for="${id}"]`).count());
    assert.doesNotMatch(await field.getAttribute("class") ?? "", /fluent-field-/);
    const painted = component === "combobox" ? page.locator('[data-slot=input-group]').filter({ has: field }) : field;
    await page.addStyleTag({ content: "* { transition: none !important }" });
    const color = () => painted.evaluate(el => getComputedStyle(el).backgroundColor);
    const dark = await color();
    await field.evaluate(el => el.setAttribute("data-appearance", "underline"));
    assert.equal(await color(), dark);
    await frame.evaluate(el => el.classList.remove("fluent-field-filled-darker"));
    assert.notEqual(await color(), dark);
    await field.focus();
    assert.ok(await field.evaluate(el => el === document.activeElement));
    await page.keyboard.press("Escape");
  }
});

test("the introduction keeps keyboard links and validation accessible at 200% text size", async t => {
  const page = await open(t, "", { width: 390, height: 844 });
  const guide = page.locator("#interaction-states");
  const input = guide.getByLabel("Project name");
  const mode = guide.getByLabel("Control state");
  await mode.selectOption("invalid");
  assert.equal(await input.getAttribute("aria-invalid"), "true");
  assert.equal(await input.getAttribute("aria-describedby"), "project-error");
  assert.ok(await guide.locator("#project-error").evaluate(contrast, false) >= 4.5);
  await input.fill("Review");
  await mode.selectOption("default");
  assert.equal(await input.getAttribute("aria-invalid"), null);
  assert.equal(await input.getAttribute("aria-describedby"), null);
  await guide.getByRole("button", { name: "Reset" }).press("Tab");
  const link = guide.getByRole("link", { name: "Tabs" });
  assert.ok(await link.evaluate(el => el.matches(":focus-visible")));
  await page.evaluate(() => { document.documentElement.style.fontSize = "200%"; });
  assert.ok(await guide.evaluate(el => el.scrollWidth <= el.clientWidth));
  await link.press("Enter");
  await page.locator("#example-basic [role=tab]").first().waitFor();
});

test("retired visual attributes cannot select or override a class", async t => {
  const page = await open(t, "");
  const { typographyStyles } = await import("@fluentui/react-theme");
  const failures = await page.locator(".playground").evaluate((root, roles) => {
    const host = root.appendChild(document.createElement("div"));
    host.innerHTML = `
      <div data-slot="alert"><svg></svg>Message</div>
      <div data-slot="card">Card</div>
      <input data-slot="input" />
      <div data-slot="table-container"><table data-slot="table"><tbody><tr><td data-slot="table-cell">Cell</td></tr></tbody></table></div>
      <span>Label</span>`;
    const failures: string[] = [];
    function check(selector: string, attribute: string, values: string[], choice: string) {
      const target = host.querySelector<HTMLElement>(selector)!;
      const paint = () => {
        const element = target.tagName === "TABLE" ? target.parentElement! : target;
        return [element, ...element.querySelectorAll("*")].map(node => {
          const css = getComputedStyle(node);
          return [css.color, css.backgroundColor, css.borderColor, css.height, css.borderRadius, css.boxShadow,
            css.fontFamily, css.fontSize, css.fontWeight, css.lineHeight, getComputedStyle(node, "::after").borderColor].join("/");
        }).join(",");
      };
      for (const className of ["", choice]) {
        target.className = className;
        const expected = paint();
        for (const value of values) {
          target.setAttribute(attribute, value);
          if (paint() !== expected) failures.push([selector, className, attribute, value].join(" "));
          target.removeAttribute(attribute);
        }
      }
      target.className = "";
    }
    check("[data-slot=alert]", "data-intent", ["info", "success", "warning", "error"], "fluent-intent-warning");
    check("[data-slot=card]", "data-appearance", ["filled-alternative", "outline", "subtle"], "fluent-card-outline");
    check("input", "data-appearance", ["underline", "filled-lighter", "filled-darker"], "fluent-field-filled-darker");
    check("table", "data-appearance", ["card"], "fluent-table-extra-small");
    check("table", "data-size", ["medium", "small", "extra-small"], "fluent-table-card fluent-table-small");
    check("span", "data-typography", roles, "fluent-type-caption-1");
    return failures;
  }, Object.keys(typographyStyles).map(name => name.replace(/([A-Z0-9])/g, "-$1").toLowerCase()));
  assert.deepEqual(failures, []);
});

test("named compound fields preserve labels, descriptions and submission across disabled states", async t => {
  const { createServer } = await import("vite");
  const { createElement: h } = await import("react");
  const { renderToStaticMarkup } = await import("react-dom/server");
  const vite = await createServer({
    cacheDir: "node_modules/.vite-form-test",
    server: { middlewareMode: true, ws: false, watch: null },
    optimizeDeps: { noDiscovery: true },
  });
  t.after(() => vite.close());
  const { Combobox, ComboboxInput } = await vite.ssrLoadModule("/src/components/ui/combobox.tsx");
  const { NativeSelect } = await vite.ssrLoadModule("/src/components/ui/native-select.tsx");
  const page = await open(t, "");
  const host = page.locator("#interaction-states");
  for (const disabled of [false, true]) {
    const field = (id: string) => ({
      id, disabled, className: id === "from" ? "w-full bg-muted" : "w-full [&>select]:bg-muted", "aria-invalid": true, "aria-describedby": id + "-error",
    });
    const markup = renderToStaticMarkup(h("form", { id: "route" }, h("fieldset", {},
      h("label", { htmlFor: "from" }, "From"),
      h(Combobox, { name: "origin", disabled, items: ["Rome"], defaultValue: "Rome" }, h(ComboboxInput, field("from"))),
      h("span", { id: "from-error" }, "Check origin"),
      h("label", { htmlFor: "to" }, "To"),
      h(NativeSelect, { ...field("to"), name: "destination" }, h("option", { value: "Milan" }, "Milan")),
      h("span", { id: "to-error" }, "Check destination"),
    )));
    await host.evaluate((el, html) => { el.querySelector("#route")?.remove(); el.insertAdjacentHTML("beforeend", html); }, markup);
    const form = host.locator("#route");
    const values = () => form.evaluate(el => Object.fromEntries(new FormData(el as HTMLFormElement)));
    assert.deepEqual(await values(), disabled ? {} : { origin: "Rome", destination: "Milan" });
    for (const id of ["from", "to"]) {
      const control = form.locator("#" + id);
      assert.equal(await control.getAttribute("aria-invalid"), "true");
      assert.equal(await control.getAttribute("aria-describedby"), id + "-error");
      assert.equal(await control.isDisabled(), disabled);
      if (!disabled) {
        await form.locator(`label[for="${id}"]`).click();
        assert.ok(await control.evaluate(el => document.activeElement === el));
      }
    }
    await form.locator("fieldset").evaluate(el => el.setAttribute("disabled", ""));
    assert.deepEqual(await values(), {});
  }
});

test("inline InputGroup add-ons keep space for focus on both logical edges", async t => {
  const page = await open(t, "?component=input-group");
  for (const [component, child] of [["input-group", "button"], ["input-group", "svg"], ["combobox", "button"]]) {
    const selector = `[data-slot=input-group-addon][data-align^=inline] > ${child}:visible`;
    await example(page, component, selector);
    for (const align of component === "combobox" ? ["end"] : ["start", "end"]) {
      const item = page.locator(`main [data-slot=input-group-addon][data-align=inline-${align}] > ${child}:visible`).first();
      const gaps = await item.evaluate((node, edge) => {
        const group = node.closest<HTMLElement>("[data-slot=input-group]")!;
        const original = group.dir;
        const values = ["ltr", "rtl"].map(dir => {
          group.dir = dir;
          const box = group.getBoundingClientRect();
          const control = node.getBoundingClientRect();
          return (dir === "ltr") === (edge === "start") ? control.left - box.left : box.right - control.right;
        });
        group.dir = original;
        return values;
      }, align);
      assert.ok(gaps[0] > 2 && Math.abs(gaps[0] - gaps[1]) < 0.1, `${component} ${child} ${align}: ${gaps}`);
    }
  }
});

test("clicking Status beside a padded selection cell leaves the payment unselected", async t => {
  const page = await open(t, "?component=data-table");
  const cells = page.locator("#example-demo tbody tr td:first-child");
  const row = page.locator("#example-demo tbody tr").first();
  const checkbox = row.getByRole("checkbox");
  await checkbox.scrollIntoViewIfNeeded();
  const padded = cn(await cells.first().getAttribute("class"), "p-4");
  await cells.evaluateAll((nodes, classes) => nodes.forEach(cell => cell.setAttribute("class", classes)), padded);
  const status = row.getByRole("cell").nth(1);
  const bounds = await status.boundingBox();
  assert.ok(bounds);
  await page.mouse.click(bounds.x + 3, bounds.y + bounds.height / 2);
  assert.equal(await checkbox.isChecked(), false);
  await checkbox.click();
  assert.equal(await checkbox.isChecked(), true);
});

test("translated actions leave the actual Alert message readable at mobile widths", async t => {
  const page = await open(t, "?component=alert");
  const alert = page.locator("#example-with-actions [data-slot=alert]").first();
  await alert.waitFor();
  await page.evaluate(() => document.fonts.ready);
  for (const width of [260, 320, 390]) {
    const collisions = await alert.evaluate((element, width) => {
      const button = element.querySelector("button")!;
      const range = document.createRange();
      range.selectNodeContents(element.querySelector("[data-slot=alert-title]")!);
      element.style.width = width + "px";
      return ["Annulla invio", "Rückgängig", "Undo changes"].filter(label => {
        button.textContent = label;
        const b = button.getBoundingClientRect();
        return Array.from(range.getClientRects()).some(r =>
          r.left < b.right && r.right > b.left && r.top < b.bottom && r.bottom > b.top);
      });
    }, width);
    assert.deepEqual(collisions, [], `Message intersects action at ${width}px`);
  }
});

test("Drawer and Sheet use the same provider overlay as Dialog", async t => {
  const page = await open(t, "");
  for (const dark of [false, true]) {
    await choosePalette(page, "web", dark);
    const colors = await page.locator(".playground").evaluate(root => {
      const probe = root.appendChild(document.createElement("div"));
      probe.className = "bg-black/10 supports-backdrop-filter:backdrop-blur-xs";
      const result = ["dialog", "drawer", "sheet"].map(name => {
        probe.dataset.slot = name + "-overlay";
        return [getComputedStyle(probe).backgroundColor, getComputedStyle(probe).backdropFilter];
      });
      probe.remove();
      return result;
    });
    assert.deepEqual(colors, Array(3).fill([dark ? teamsDarkTheme.colorBackgroundOverlay : webLightTheme.colorBackgroundOverlay, "none"]));
  }
});

test("active sidebar indicators sit beyond the logical leading edge", async t => {
  const page = await open(t, "?component=button");
  const link = page.locator('[data-slot=sidebar-menu-button][aria-current=page]').first();
  for (const dir of ["ltr", "rtl"]) {
    assert.deepEqual(await link.evaluate((node, dir) => {
      node.setAttribute("dir", dir);
      const mark = getComputedStyle(node, "::before");
      return [mark.insetInlineStart, mark.width, getComputedStyle(node).overflow];
    }, dir), ["-6px", "4px", "visible"]);
  }
});

test("invalid underline groups keep their rounded error frame even during focus", async t => {
  const page = await open(t, "?component=input-group");
  const group = page.locator('section[aria-label="Underline"] [data-slot=input-group]').filter({ has: page.locator("[aria-invalid=true]") }).first();
  await page.addStyleTag({ content: "* { transition:none !important }" });
  for (const dark of [false, true]) {
    await choosePalette(page, "web", dark);
    for (const focus of [false, true]) {
      if (focus) await group.locator("input").focus();
      const state = await group.evaluate(el => {
        const css = getComputedStyle(el);
        const probe = el.appendChild(document.createElement("i"));
        probe.style.color = "var(--colorPaletteRedBorder2)";
        const expected = getComputedStyle(probe).color;
        probe.remove();
        return [parseFloat(css.borderRadius) > 0, css.borderTopWidth, css.borderColor === expected];
      });
      assert.deepEqual(state, [true, "1px", true]);
    }
  }
});

test("Toast and Sonner invert the entire notification using the live theme", async t => {
  for (const component of ["toast", "sonner"]) {
    const page = await open(t, "?component=" + component);
    for (const dark of [false, true]) {
      await choosePalette(page, "web", dark);
      await page.getByRole("button", { name: component === "toast" ? "Show toast" : "Show inverted", exact: true }).last().click();
      const notification = page.locator(component === "toast" ? "[data-slot=toast].fluent-toast-inverted" : "[data-sonner-toast].fluent-toast-inverted").last();
      await notification.waitFor();
      assert.equal(await notification.evaluate(el => getComputedStyle(el).borderRadius), SHADCN_FLUENT_RADIUS_TOKENS.borderRadiusXLarge);
      const colors = await notification.evaluate(el => {
        const probe = el.appendChild(document.createElement("i"));
        probe.style.color = "var(--colorNeutralForegroundInverted)";
        probe.style.background = "var(--colorNeutralBackgroundInverted)";
        const result = [getComputedStyle(el).backgroundColor === getComputedStyle(probe).backgroundColor,
          ...[el, el.querySelector("[data-description], [data-slot=toast-description]")!].map(node => getComputedStyle(node).color === getComputedStyle(probe).color)];
        probe.remove();
        return result;
      });
      assert.deepEqual(colors, [true, true, true], component);
      await page.reload();
    }
  }
});

test("Line tabs leave clear space between the text and the indicator", async t => {
  const page = await open(t, "?component=tabs");
  const tab = page.locator("#example-line [role=tab][data-active]");
  const gap = await tab.evaluate(el => {
    const line = getComputedStyle(el, "::after");
    const text = document.createRange();
    text.selectNodeContents(el);
    return el.getBoundingClientRect().bottom - parseFloat(getComputedStyle(el).borderBottomWidth)
      - parseFloat(line.bottom) - parseFloat(line.height) - text.getBoundingClientRect().bottom;
  });
  assert.ok(gap >= 6, "Space below the label in px " + gap);
  assert.equal(await page.locator("#example-basic [role=tablist]").evaluate(el => el.getBoundingClientRect().height), 32);
});

async function expectToken(target: Locator, property: "backgroundColor" | "borderTopColor" | "color", name: string) {
  const [actual, expected] = await target.evaluate((el, { property, name }) => {
    const probe = el.appendChild(document.createElement("span"));
    probe.style.color = "var(--color" + name + ")";
    const pair = [getComputedStyle(el)[property], getComputedStyle(probe).color];
    probe.remove();
    return pair;
  }, { property, name });
  assert.equal(actual, expected, target.toString() + " " + name);
}

for (const [component, actions] of Object.entries({
  button: [
    ["Default", "backgroundColor", "BrandBackgroundHover", "BrandBackgroundPressed"],
    ["Secondary", "backgroundColor", "NeutralBackground1Hover", "NeutralBackground1Pressed"],
    ["Outline", "borderTopColor", "NeutralStroke1Hover", "NeutralStroke1Pressed"],
    ["Ghost", "backgroundColor", "SubtleBackgroundHover", "SubtleBackgroundPressed"],
    ["Destructive", "backgroundColor", "StatusDangerBackground1", "StatusDangerBackground2"],
    ["Link", "color", "BrandForegroundLinkHover", "BrandForegroundLinkPressed"],
  ],
  calendar: [[".rdp-root nav button:not([aria-disabled=true])", "backgroundColor", "SubtleBackgroundHover", "SubtleBackgroundPressed"]],
  "message-scroller": [["#example-previous-context [data-slot=message-scroller-button][data-active=true]", "backgroundColor", "NeutralBackground1Hover", "NeutralBackground1Pressed"]],
  pagination: [["#example-simple a:not([aria-current])", "backgroundColor", "SubtleBackgroundHover", "SubtleBackgroundPressed"]],
  "navigation-menu": [["#example-basic [data-slot=navigation-menu-link]", "backgroundColor", "SubtleBackgroundHover", "SubtleBackgroundPressed"]],
  menubar: [["#example-basic [data-slot=menubar-trigger]", "backgroundColor", "SubtleBackgroundHover", "SubtleBackgroundPressed"]],
} as const)) {
  test("Fluent action states in " + component, async t => {
    const page = await open(t, "?component=" + component);
    await page.addStyleTag({ content: "* { transition: none !important }" });
    for (const dark of [false, true]) {
      await choosePalette(page, "web", dark);
      if (component === "message-scroller") {
        const viewport = page.locator("#example-previous-context [data-slot=message-scroller-viewport]");
        await viewport.scrollIntoViewIfNeeded();
        await viewport.evaluate(el => { el.scrollTop = 0; });
      }
      for (const [selector, property, hover, pressed] of actions) {
        const target = (component === "button" ? page.getByRole("button", { name: selector, exact: true }) : page.locator(selector)).first();
        await target.hover();
        await expectToken(target, property, hover);
        await page.mouse.down();
        await expectToken(target, property, pressed);
        if (component !== "menubar") await page.mouse.move(0, 0);
        await page.mouse.up();
        if (component === "menubar") {
          await page.locator("#example-basic [data-slot=menubar-trigger][aria-expanded=true]").waitFor();
          await expectToken(target, "backgroundColor", "SubtleBackgroundSelected");
          await page.keyboard.press("Escape");
        }
      }
      if (component === "navigation-menu" || component === "pagination") {
        const current = page.locator(component === "pagination" ? "#example-simple [aria-current=page]" : "[data-slot=navigation-menu-link][aria-current=page]").first();
        await expectToken(current, "backgroundColor", "SubtleBackgroundSelected");
      }
      if (component === "navigation-menu") {
        const trigger = page.locator("#example-basic [data-slot=navigation-menu-trigger]").first();
        await trigger.press("Enter");
        await page.locator("#example-basic [data-slot=navigation-menu-trigger][aria-expanded=true]").waitFor();
        await expectToken(trigger, "backgroundColor", "SubtleBackgroundSelected");
        await page.keyboard.press("Escape");
      }
    }
  });
}

test("Tooltip content and arrow use the provider surface or its explicit inverse", async t => {
  const page = await open(t, "?component=tooltip");
  for (const dark of [false, true]) {
    await choosePalette(page, "web", dark);
    for (const inverted of [false, true]) {
      await page.getByRole("button", { name: inverted ? "Show inverted tooltip" : "Show Tooltip", exact: true }).first().hover();
      const tip = page.locator("[data-slot=tooltip-content][data-open]");
      await tip.waitFor();
      const bg = inverted ? "NeutralBackgroundInverted" : "NeutralBackground1";
      await expectToken(tip, "backgroundColor", bg);
      await expectToken(tip, "color", inverted ? "NeutralForegroundInverted" : "NeutralForeground1");
      await expectToken(tip.locator(":scope > .rotate-45"), "backgroundColor", bg);
      await page.keyboard.press("Escape");
      await tip.waitFor({ state: "hidden" });
    }
  }
});
