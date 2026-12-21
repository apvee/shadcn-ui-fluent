import assert from "node:assert/strict";
import { test } from "node:test";
import { type Locator } from "playwright";
import { open, example, contrast, choosePalette } from "./fixtures.ts";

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
  await expectToken(skeleton, "backgroundColor", "NeutralStencil1");
  assert.equal(await skeleton.evaluate(el => getComputedStyle(el).animationName), "none");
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
  breadcrumb: [['main [data-slot="breadcrumb-link"]', "backgroundColor", "SubtleBackgroundHover", "SubtleBackgroundPressed"]],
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

test("invalid choices keep Fluent selection colors and a visible keyboard outline", async t => {
  const page = await open(t, "?component=field");
  await page.addStyleTag({ content: "* { transition: none !important }" });
  for (const dark of [false, true]) {
    await choosePalette(page, "teams", dark);
    for (const slot of ["checkbox", "radio-group-item", "switch"]) {
      const control = page.locator(`main [data-slot=${slot}][aria-invalid=true]`).first();
      await page.keyboard.press("Tab");
      await control.focus();
      const state = await control.evaluate(el => {
        const css = getComputedStyle(el);
        const probe = el.parentElement!.appendChild(document.createElement("i"));
        probe.style.color = "var(--colorStrokeFocus2)";
        const focus = getComputedStyle(probe).color;
        probe.style.color = "var(--colorNeutralStrokeAccessible)";
        const neutral = getComputedStyle(probe).color;
        probe.remove();
        return {
          focus, neutral, border: css.borderTopColor, checked: el.getAttribute("aria-checked"),
          shadow: css.boxShadow, outline: css.outline, background: css.backgroundColor,
        };
      });
      assert.equal(state.outline, state.focus + " solid 2px", slot);
      assert.doesNotMatch(state.shadow, /0px 0px 0px 3px/, slot);
      if (state.checked === "false") assert.equal(state.border, state.neutral, slot);
      await control.blur();
      assert.equal(await control.evaluate(el => getComputedStyle(el).backgroundColor), state.background);
      assert.doesNotMatch(await control.evaluate(el => getComputedStyle(el).boxShadow), /0px 0px 0px 3px/);
    }
  }
});

test("Tab, Accordion and Toggle show the Fluent keyboard stroke without a Nova halo", async t => {
  const page = await open(t, "");
  for (const [component, slot] of [["tabs", "tabs-trigger"], ["accordion", "accordion-trigger"], ["toggle", "toggle"]]) {
    const trigger = await example(page, component, `[data-slot=${slot}]:not([data-disabled], :disabled)`);
    await page.addStyleTag({ content: "* { transition: none !important }" });
    await page.keyboard.press("Tab");
    await trigger.focus();
    const [outline, shadow] = await trigger.evaluate(el => [getComputedStyle(el).outline, getComputedStyle(el).boxShadow]);
    assert.match(outline, /solid 2px/, component);
    assert.doesNotMatch(shadow, /0px 0px 0px 3px/, component);
  }
});
