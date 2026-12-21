import assert from "node:assert/strict";
import { test } from "node:test";
import { open, example, choosePalette } from "./fixtures.ts";

test("Questionnaire keeps the stock standalone description next to its legend", async t => {
  const page = await open(t, "?component=questionnaire");
  const description = page.locator("#example-standalone [data-slot=questionnaire-description]").first();
  assert.equal(await description.evaluate(el =>
    el.getBoundingClientRect().top - el.previousElementSibling!.getBoundingClientRect().bottom
  ), 0);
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

test("invalid underline groups restore the underline while editing", async t => {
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
      assert.deepEqual(state, [!focus, "1px", !focus]);
    }
  }
});

async function checkField(frame: import("playwright").Locator, invalid: boolean, focused: boolean) {
  const state = await frame.evaluate((el, errorBorder) => {
    const css = getComputedStyle(el);
    const probe = el.parentElement!.appendChild(document.createElement("i"));
    probe.style.color = errorBorder ? "var(--colorPaletteRedBorder2)"
      : el.matches("select") ? "var(--colorNeutralStroke1)" : "var(--colorNeutralStroke1Pressed)";
    const expected = getComputedStyle(probe).color;
    probe.style.color = "var(--colorCompoundBrandStroke)";
    const brand = getComputedStyle(probe).color;
    probe.remove();
    return { border: css.borderTopColor, expected, brand, gradient: css.backgroundImage, shadow: css.boxShadow, line: css.backgroundSize };
  }, invalid && !focused);
  assert.equal(state.border, state.expected);
  if (focused) assert.ok(state.gradient.includes(state.brand), state.gradient);
  assert.doesNotMatch(state.shadow, /0px 0px 0px 3px/);
  assert.equal(state.line, focused ? "100% 2px" : "0% 2px");
}

for (const [component, slot] of [
  ["input", "input"], ["textarea", "textarea"], ["questionnaire", "questionnaire-input"],
  ["select", "select-trigger"], ["native-select", "native-select"], ["input-group", "input-group"],
  ["combobox", "input-group"], ["combobox", "combobox-chips"],
]) {
  test(`${component} (${slot}) uses the Fluent focus line and invalid border without an outer ring`, async t => {
    const page = await open(t, "?component=" + component);
    await page.addStyleTag({ content: "* { transition: none !important }" });
    const field = page.locator(`main [data-slot=example-content] [data-slot=${slot}]:not(:disabled, :has(> :disabled))`).first();
    const control = slot === "input-group" || slot === "combobox-chips" ? field.locator("input, textarea").first() : field;
    for (const dark of [false, true]) {
      await choosePalette(page, "web", dark);
      await control.focus();
      await checkField(field, false, true);
      await control.blur();
      await control.evaluate(el => el.setAttribute("aria-invalid", "true"));
      await checkField(field, true, false);
      await control.focus();
      await checkField(field, true, true);
      assert.equal(await control.getAttribute("aria-invalid"), "true");
      await control.blur();
      await checkField(field, true, false);
      await control.evaluate(el => el.removeAttribute("aria-invalid"));
    }
    if (slot === "combobox-chips") {
      await page.locator("header.sticky").getByRole("radio", { name: "Nova" }).check();
      await control.focus();
      assert.match(await field.evaluate(el => getComputedStyle(el).boxShadow), /0px 0px 0px 3px/);
    }
  });
}

test("OTP moves the Fluent focus line between digits and suppresses both Nova rings", async t => {
  const page = await open(t, "?component=input-otp");
  await page.addStyleTag({ content: "* { transition: none !important }" });
  const input = page.locator("#simple");
  const slots = page.locator("[data-input-otp-container]:has(#simple) [data-slot=input-otp-slot]");
  const group = page.locator("#example-invalid-state [data-slot=input-otp-group]").last();
  for (const dark of [false, true]) {
    await choosePalette(page, "web", dark);
    await input.focus();
    await slots.first().and(page.locator("[data-active=true]")).waitFor();
    await checkField(slots.first(), false, true);
    await input.press("1");
    await slots.nth(1).and(page.locator("[data-active=true]")).waitFor();
    await checkField(slots.nth(1), false, true);
    await input.evaluate(el => el.setAttribute("aria-invalid", "true"));
    await checkField(slots.nth(1), true, true);
    await input.evaluate(el => el.removeAttribute("aria-invalid"));
    await input.press("Backspace");
    await checkField(group.locator("[data-slot=input-otp-slot]").last(), true, false);
    await page.locator("#invalid").focus();
    await checkField(group.locator("[data-active=true]"), true, true);
    assert.doesNotMatch(await group.evaluate(el => getComputedStyle(el).boxShadow), /0px 0px 0px 3px/);
  }
  await page.locator("header.sticky").getByRole("radio", { name: "Nova" }).check();
  await input.focus();
  assert.match(await slots.first().evaluate(el => getComputedStyle(el).boxShadow), /0px 0px 0px 3px/);
});

test("invalid appearances restore the brand line without a red frame during focus", async t => {
  const page = await open(t, "?component=combobox");
  await page.addStyleTag({ content: "* { transition: none !important }" });
  for (const dark of [false, true]) {
    await choosePalette(page, "web", dark);
    for (const name of ["Underline", "Filled lighter", "Filled darker"]) {
      const field = page.locator(`section[aria-label="${name}"] [data-slot=input-group]:has(> [aria-invalid=true])`).first();
      const input = field.locator("input");
      const border = () => field.evaluate(el => getComputedStyle(el).borderTopColor);
      const rest = await border();
      assert.equal(rest === "rgba(0, 0, 0, 0)", name === "Underline");
      await input.focus();
      assert.equal(await border(), "rgba(0, 0, 0, 0)", name);
      assert.equal(await field.evaluate(el => getComputedStyle(el).borderBottomColor), "rgba(0, 0, 0, 0)");
      await input.blur();
      assert.equal(await border(), rest);
    }
  }
});

test("focus on a group button keeps the field in its editing state", async t => {
  const page = await open(t, "");
  for (const component of ["input-group", "combobox"]) {
    const button = await example(page, component, "[data-slot=input-group]:has(> [aria-invalid=true]) button");
    await page.addStyleTag({ content: "* { transition: none !important }" });
    const field = button.locator("xpath=ancestor::*[@data-slot='input-group'][1]");
    await button.focus();
    await checkField(field, true, true);
    await button.blur();
    await checkField(field, true, false);
  }
});
