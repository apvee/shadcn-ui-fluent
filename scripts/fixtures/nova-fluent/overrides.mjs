import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { join, resolve } from "node:path";
import { bundle } from "./visual.mjs";

const { chromium } = createRequire(resolve("playground/package.json"))("playwright");

async function style(page, id, ...properties) {
  return page.locator("#" + id).evaluate((element, properties) => {
    const css = getComputedStyle(element);
    return Object.fromEntries(properties.map(name => {
      const value = css.getPropertyValue(name);
      // A zero-size ring has no visible color. Its color token varies by theme.
      if (name === "box-shadow") {
        return [name, value.split(/, (?![^()]*\))/).filter(layer => !layer.endsWith(" 0px 0px 0px 0px"))];
      }
      return [name, value];
    }));
  }, properties);
}

async function originalCases(page, width) {
  const bg = "background-color", border = "border-color", radius = "border-radius", shadow = "box-shadow";
  const cases = {
    transition: await style(page, "nofx", "transition-property"),
    custom: await style(page, "custom", "height", radius, bg, border),
    inputGroup: await style(page, "groupCustom", bg, border),
    textarea: await style(page, "area", bg, border),
    button: await style(page, "button", bg),
    disabledButton: await style(page, "disable", bg, "color", "opacity"),
    badge: await style(page, "tag", bg, radius),
    cell: await style(page, "cell", "height", "padding-block"),
    flat: await style(page, "flat", shadow),
    // Only the shadow was overridden. The default ring still follows the theme.
    shadow: await style(page, "shadow", "--tw-shadow"),
    strong: await style(page, "strong", shadow),
    image: await style(page, "image", "background-image", bg),
    invalid: await style(page, "invalid", border, shadow),
    inline: await style(page, "inline", bg, border),
    disabled: await style(page, "disabled", bg, "opacity"),
    responsive: await style(page, "responsive", "height", bg, ...width >= 640 ? [radius, border] : []),
    red: await style(page, "red", bg, border),
  };
  await page.locator("#custom").focus();
  cases.focus = await style(page, "custom", border, shadow);
  await page.locator("#button").hover();
  cases.hover = await style(page, "button", bg);
  await page.locator("#area").focus();
  await page.keyboard.press("Tab");
  await page.locator("#button:focus-visible").waitFor();
  cases.buttonFocus = await style(page, "button", shadow);
  await page.locator("#item").hover();
  cases.row = await style(page, "item", bg);
  await page.getByRole("button", { name: "Menu" }).click();
  cases.popover = await style(page, "panel", bg, shadow);
  await page.keyboard.press("Escape");
  await page.locator("#panel").waitFor({ state: "hidden" });
  await page.getByRole("button", { name: "Dialog" }).click();
  cases.dialog = await style(page, "dialog", "max-width", shadow);
  return cases;
}

async function responsiveButtons(page, kind) {
  const background = async id => (await style(page, id, "background-color"))["background-color"];
  const buttons = {};
  if (kind === "fluent") {
    const dark = await page.locator("#primary").evaluate(node => node.matches(".dark *"));
    assert.equal(await background("primary"), dark ? "rgb(17, 94, 163)" : "rgb(15, 108, 189)");
    await page.locator("#primary").hover();
    assert.equal(await background("primary"), dark ? "rgb(15, 108, 189)" : "rgb(17, 94, 163)");
    await page.mouse.down();
    try {
      assert.equal(await background("primary"), "rgb(12, 59, 94)");
    } finally {
      await page.mouse.up();
    }
  }
  for (const suffix of ["Sm", "DarkSm"]) {
    const outline = "outline" + suffix, primary = "primary" + suffix;
    const rest = await background(outline);
    await page.locator("#" + primary).hover();
    const hover = await background(primary);
    await page.locator("#" + outline).focus();
    await page.keyboard.press("Tab");
    await page.locator("#" + primary + ":focus-visible").waitFor();
    // The consumer sets ring width only. Color still comes from the theme.
    const shadow = (await style(page, primary, "box-shadow"))["box-shadow"];
    buttons[suffix] = { rest, hover, ring: shadow[0].split(" ").at(-1) };
  }
  return buttons;
}

async function additionalCases(page, provider, kind) {
  const external = {};
  if (provider === "Section") {
    for (const id of ["utility", "external"]) {
      external[id] = await style(page, id, "border-color", "background-color", "background-image", "transition-property");
    }
  }
  const previous = await style(page, "previous", "opacity");
  const bottom = await style(page, "bottom", "border-bottom-color");
  const explicit = await page.evaluate(() => {
    const color = id => getComputedStyle(document.getElementById(id)).backgroundColor;
    const input = document.getElementById("inputColor");
    const background = color(input.id);
    input.style.backgroundColor = "var(--input)";
    const token = color(input.id);
    input.style.removeProperty("background-color");
    return { disabled: color("disabledTransparent"), dark: color("darkTransparent"), background, token };
  });
  const colors = {};
  for (const id of ["normal", "sm", "darkSm", "nested"]) {
    const input = page.locator("#" + id);
    const background = () => input.evaluate(node => getComputedStyle(node).backgroundColor);
    const rest = await background();
    await input.focus();
    colors[id] = { rest, focus: await background() };
  }
  const buttons = await responsiveButtons(page, kind);
  if (kind === "fluent") {
    // cn removes the default utilities when a consumer replaces them.
    const classes = await page.locator("#custom").evaluate(node => [...node.classList]);
    for (const token of ["h-8", "rounded-lg", "bg-transparent", "border-input", "dark:bg-input/30"]) {
      assert.ok(!classes.includes(token), token);
    }
    for (const id of ["nofx", "group"]) {
      assert.equal((await style(page, id, "transition-property"))["transition-property"], "none");
    }
    for (const forcedColors of ["none", "active"]) {
      await page.emulateMedia({ forcedColors });
      await page.locator("#bottom").focus();
      for (const [id, control] of [["noImage", "noImage"], ["invalidNoImage", "invalidNoImage"], ["group", "child"]]) {
        const rest = await style(page, id, "box-shadow", "outline-style");
        await page.keyboard.press("Tab");
        await page.locator("#" + control + ":focus-visible").waitFor();
        const focus = await style(page, id, "background-image", "box-shadow", "outline-style", "outline-width");
        assert.equal(focus["background-image"], "none");
        if (forcedColors === "active") {
          assert.equal(focus["outline-style"], "solid");
          assert.ok(parseFloat(focus["outline-width"]) >= 2);
          assert.notEqual(focus["outline-style"], rest["outline-style"], id);
        } else {
          assert.ok(focus["box-shadow"].some(layer => !layer.startsWith("rgba(0, 0, 0, 0)") && layer.endsWith(" 3px")), id);
          assert.notDeepEqual(focus["box-shadow"], rest["box-shadow"], id);
        }
      }
    }
    await page.emulateMedia({ forcedColors: "none" });
  }
  return { external, previous, bottom, colors, explicit, buttons };
}

async function inspect(browser, app, directory, kind, provider, colorScheme, width) {
  const page = await browser.newPage({ viewport: { width, height: 1400 }, colorScheme });
  page.setDefaultTimeout(4000);
  try {
    await page.setContent(`<!doctype html><body data-provider="${provider}"><div id="root"></div></body>`);
    await page.addStyleTag({ path: join(directory, kind + "-cases.css") });
    await page.addStyleTag({ content: "* { animation: none !important; transition-duration: 0s !important }" });
    await page.addScriptTag({ content: app });
    await page.locator("#nested").waitFor();
    const extra = await additionalCases(page, provider, kind);
    // A changed upstream hook can lose its styling without breaking interaction.
    if (kind === "fluent" && provider === "Document" && width === 980) {
      const field = page.locator("#normal");
      await field.evaluate(node => node.setAttribute("data-slot", "editor"));
      assert.equal((await style(page, "normal", "background-image"))["background-image"], "none");
      await field.fill("Nova");
      assert.equal(await field.inputValue(), "Nova");
      const button = page.locator("#button");
      await button.evaluate(node => {
        node.classList.remove("group/button");
        node.addEventListener("click", () => { node.dataset.clicked = "true"; }, { once: true });
      });
      await button.focus();
      await page.keyboard.press("Enter");
      assert.equal(await button.getAttribute("data-clicked"), "true");
      await button.evaluate(node => node.classList.add("group/button"));
    }
    const original = await originalCases(page, width);
    return { original, ...extra };
  } finally {
    await page.close();
  }
}

export async function compareOverrides(directory) {
  const app = await bundle("overrides.tsx");
  const browser = await chromium.launch();
  const results = [], failures = [];
  try {
    for (const provider of ["Document", "Section"]) {
      for (const mode of ["light", "dark"]) {
        for (const width of [390, 980]) {
          const label = `${provider} ${mode} ${width}`;
          const nova = await inspect(browser, app, directory, "nova", provider, mode, width);
          const fluent = await inspect(browser, app, directory, "fluent", provider, mode, width);
          const count = Object.keys(nova.original).length;
          assert.equal(count, 23);
          assert.deepEqual(fluent.original, nova.original);
          assert.deepEqual(fluent.external, nova.external);
          assert.deepEqual(fluent.bottom, nova.bottom);
          assert.deepEqual(fluent.previous, nova.previous);
          const light = "rgb(255, 255, 255)", dark = "rgb(41, 41, 41)";
          for (const suffix of ["Sm", "DarkSm"]) {
            const active = width >= 640 && (suffix === "Sm" || mode === "dark");
            const reference = nova.buttons[suffix];
            const expected = {
              // Nova's dark:bg-input/30 beats sm:bg-blue-200 in dark mode.
              rest: active && (mode === "light" || suffix === "DarkSm") ? reference.rest : "rgba(0, 0, 0, 0)",
              hover: active ? reference.hover : mode === "dark" ? "rgb(15, 108, 189)" : "rgb(17, 94, 163)",
              ring: active ? reference.ring : "1px",
            };
            for (const [id, value] of Object.entries(expected)) {
              const actual = fluent.buttons[suffix][id];
              if (value !== actual) failures.push({ label, suffix, id, expected: value, actual });
            }
          }
          const expected = {
            disabled: nova.explicit.disabled,
            dark: mode === "dark" ? nova.explicit.dark : light,
            background: mode === "light" ? fluent.explicit.token : dark,
          };
          for (const [id, value] of Object.entries(expected)) {
            const actual = fluent.explicit[id];
            if (value !== actual) failures.push({ label, id, expected: value, actual });
          }
          for (const state of ["rest", "focus"]) {
            const surface = mode === "dark" ? dark : light;
            assert.equal(fluent.colors.normal[state], surface, label);
            assert.equal(fluent.colors.nested[state], mode === "dark" ? light : dark, label);
            for (const id of ["sm", "darkSm"]) {
              // In Nova, dark:bg-input/30 beats a standalone sm:bg-blue-200 in dark mode.
              const active = width >= 640 && (id === "darkSm") === (mode === "dark");
              const reference = nova.colors[id][state];
              assert.equal(reference !== nova.colors.normal[state], active, label + " " + id);
              const expected = active ? reference : surface;
              const actual = fluent.colors[id][state];
              if (expected !== actual) failures.push({ label, id, state, expected, actual });
            }
          }
          results.push({ provider, mode, width, original: count, colors: fluent.colors });
        }
      }
    }
    assert.deepEqual(failures, [], "Input and Button overrides");
    return results;
  } finally {
    await browser.close();
  }
}
