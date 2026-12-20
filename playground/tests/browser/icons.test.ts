import assert from "node:assert/strict";
import { test } from "node:test";
import { server, open, example } from "./fixtures.ts";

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

test("Fluent line tabs keep Nova's application icon size", async t => {
  const page = await open(t, "");
  const tab = await example(page, "tabs", "[data-slot=tabs-list][data-variant=line] [data-slot=tabs-trigger]");
  assert.equal(await tab.evaluate(el => {
    const icon = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    el.prepend(icon);
    return icon.clientWidth;
  }), 16);
});
