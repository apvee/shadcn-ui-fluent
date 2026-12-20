import assert from "node:assert/strict";
import { test } from "node:test";
import { open, example, contrast, choosePalette } from "./fixtures.ts";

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
