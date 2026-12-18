import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { join } from "node:path";
import { out } from "./build.mjs";

const require = createRequire(new URL("../../../playground/package.json", import.meta.url));
const { webDarkTheme, webLightTheme } = require("@fluentui/react-components");
const driver = require(process.env.SECTION_PLAYWRIGHT || "playwright");
const engine = process.argv[2] || "chromium";
const css = await readFile(join(out, "section.css"), "utf8");
const js = await readFile(join(out, "part.js"), "utf8");
const browser = await driver[engine].launch({ headless: true });
const hostRules = "button {font-family:Courier;color:maroon;background:gold;border-radius:20px} .flex {display:inline-block}";

// Exercise the actual Vite output before the embedded transform can repair it.
async function checkOrdinaryDirections() {
  const page = await browser.newPage();
  await page.setContent(`<!doctype html><main class="fluent" dir="rtl" lang="en" style="--radius-lg:8px">
    <div dir="ltr" lang="ar"><div data-slot="button-group">
      <button data-slot="button" class="rounded-lg"></button><button data-slot="button"></button>
    </div></div></main>`);
  await page.addStyleTag({ content: await readFile(join(out, "compiled.css"), "utf8") });
  const edges = await page.locator("button").first().evaluate(button => {
    const wrapper = button.parentElement.parentElement;
    return ["ltr", "rtl", "ltr"].map(dir => {
      wrapper.dir = dir;
      wrapper.lang = dir === "rtl" ? "en" : "ar";
      return getComputedStyle(button).borderTopLeftRadius;
    });
  });
  assert.deepEqual(edges, ["8px", "0px", "8px"]);
  await page.close();
}

async function check(first) {
  const page = await browser.newPage({ viewport: { width: 1573, height: 1489 } });
  page.setDefaultTimeout(5000);
  const errors = [];
  page.on("pageerror", error => errors.push(error.message));
  await page.route("**/*", route => route.abort());
  const hostMode = first === "a" ? "dark" : "light";
  await page.setContent(`<!doctype html><html class="${hostMode}"><head><style>
    :root {color-scheme:${hostMode};--primary:magenta;--spacing:8px;--tw-translate-x:43px;--nova-spinner-start:77deg}
    body {background:linen;margin:17px;font:18px Georgia}
    #other {--space-x-md:37px;--space-y-md:41px}
    #widget {animation:spin 4s -2s linear paused both}
    @keyframes spin {from{opacity:0.1}to{opacity:0.5}}
    @layer host {${hostRules}}
    </style></head><body>
    <button id="native" class="flex p-4">Native</button>
    <div id="widget">External</div>
    <div class="fluent space-x-3 space-y-3" id="other"><button data-slot="button" class="bg-primary">Unrelated</button><span></span></div>
    <div id="nova" class="bg-primary p-4">Nova</div>
    <div id="a"></div><div id="b"></div>
    </body></html>`);
  const snapshot = () => page.evaluate(() => {
    const properties = ["cursor", "display", "margin", "padding", "background-color", "color", "color-scheme", "font-family", "font-size",
      "line-height", "border-radius", "box-sizing", "opacity", "--primary", "--spacing", "--tw-translate-x", "--nova-spinner-start"];
    return ["html", "body", "#native", "#widget", "#other button", "#nova"].map(selector => {
      const style = getComputedStyle(document.querySelector(selector));
      return properties.map(name => style.getPropertyValue(name));
    });
  });
  const initial = await snapshot();
  await page.addStyleTag({ content: css });
  await page.addStyleTag({ content: "@layer host {" + hostRules + "}" });
  assert.deepEqual(await snapshot(), initial);
  for (const id of ["a", "b"]) {
    const target = page.locator("#" + id);
    await target.evaluate(el => el.setAttribute("data-mount", ""));
    // Each inline module evaluates the production bundle independently.
    await page.addScriptTag({ content: js, type: "module" });
    await page.locator("#trigger" + id).waitFor();
    await target.evaluate(el => el.removeAttribute("data-mount"));
  }
  assert.deepEqual(await snapshot(), initial);
  const typed = await page.evaluate(() => CSS.supports("width", "calc(1px / 1px * 1rem)"));
  const verify = async (selector, dark, external, spacing) => {
    const probe = page.locator(selector);
    await page.waitForFunction(([selector, mode]) =>
      getComputedStyle(document.querySelector(selector)).getPropertyValue("--probe-mode").trim() === mode,
    [selector, dark ? "dark" : "light"]);
    assert.equal(await probe.evaluate(el => getComputedStyle(el).colorScheme), dark ? "dark" : "light", selector);
    const state = await probe.evaluate(el => {
      const style = getComputedStyle(el);
      const value = name => style.getPropertyValue(name).trim();
      return [
        value("--primary") === value("--colorBrandBackground") && !!value("--primary"),
        style.direction, value("--probe-" + style.direction), value(style.direction === "rtl" ? "--probe-ltr" : "--probe-rtl"),
        style.display, style.width, style.height, style.padding, style.fontSize,
        style.fontFamily.includes("Segoe"), !!el.closest("body > [data-apvee-section]"),
      ];
    });
    assert.deepEqual(state, [true, dark ? "rtl" : "ltr", "yes", "", "flex", "128px", "48px", "16px", "14px", true, external]);
    const margins = await probe.evaluate(el => Array.from(el.firstElementChild.children, child => {
      const style = getComputedStyle(child);
      return [style.marginInlineStart, style.marginInlineEnd, style.marginBlockStart, style.marginBlockEnd].map(parseFloat);
    }));
    const [x, y] = typed ? spacing : [12, 12];
    assert.deepEqual(margins, [dark ? [x, 0, y, 0] : [0, x, 0, y], [0, 0, 0, 0]], selector);
    const [token, actual, expected] = await probe.evaluate(el => {
      const error = document.createElement("span");
      error.dataset.slot = "field-error";
      const reference = document.createElement("span");
      reference.style.color = "var(--colorPaletteRedForeground1)";
      el.append(error, reference);
      const colors = [getComputedStyle(el).getPropertyValue("--colorPaletteRedForeground1").trim(),
        getComputedStyle(error).color, getComputedStyle(reference).color];
      error.remove();
      reference.remove();
      return colors;
    });
    assert.equal(token, (dark ? webDarkTheme : webLightTheme).colorPaletteRedForeground1, selector);
    assert.equal(actual, expected, selector);
  };
  const spacing = { a: [15, 9], b: [9, 15] };
  await verify("#a > .fluent > .probe", true, false, spacing.a);
  await verify("#nested .probe", false, false, [12, 12]);
  // The outer space utilities must stop at a nested section, even as a direct child.
  const nested = page.locator("#nested > [data-apvee-section]:first-child");
  assert.equal(await nested.evaluate(el => getComputedStyle(el).margin), "0px");
  await verify("#b .probe", false, false, spacing.b);
  const edges = await page.locator("#a [data-slot=button-group] > :first-child").evaluateAll(nodes =>
    nodes.map(node => {
      const style = getComputedStyle(node);
      return [style.direction, style.borderTopLeftRadius, style.borderTopRightRadius];
    }));
  assert.deepEqual(edges, [["rtl", "0px", "8px"], ["ltr", "8px", "0px"]]);
  const button = await page.locator("#b .fui-FluentProvider > [data-slot=button]").evaluate(el => {
    const style = getComputedStyle(el);
    return [style.backgroundColor, style.height, style.borderRadius, style.fontFamily.includes("Segoe"), el.id.includes("part-b-")];
  });
  assert.deepEqual(button, ["rgb(69, 103, 137)", "32px", "8px", true, true]);
  const frames = await page.locator("#b [data-slot=spinner]").evaluate(el =>
    el.getAnimations().map(anim => anim.effect.getKeyframes().length));
  assert.deepEqual(frames, [2, 3]);
  const other = first === "b" ? "a" : "b";
  for (const id of [first, other]) {
    const trigger = page.locator("#trigger" + id);
    const popup = page.locator("#popup" + id);
    assert.equal(await trigger.evaluate(el => getComputedStyle(el).cursor), "pointer");
    // Return to keyboard navigation after a pointer event. Disposing another
    // bundle must leave Fluent's keyboard indicator active in this root.
    await page.locator("#native").click();
    await page.keyboard.press("Tab");
    await trigger.focus();
    assert.ok(await trigger.evaluate(el => el.hasAttribute("data-fui-focus-visible")), id);
    await page.keyboard.press("Enter");
    await popup.waitFor();
    await verify("#popup" + id + " .probe", id === "a", true, spacing[id]);
    const style = await popup.evaluate(el => {
      window.original = el;
      const style = getComputedStyle(el);
      return [style.width, style.fontFamily.includes("Segoe"), style.getPropertyValue("--primary").trim()];
    });
    assert.deepEqual(style, ["288px", true, id === "a" ? "#ab3456" : "#456789"]);
    const ids = await page.locator("[id]").evaluateAll(els => els.map(el => el.id));
    assert.equal(new Set(ids).size, ids.length, JSON.stringify(ids));
    await page.evaluate(id => window["flip" + id](), id);
    await verify("#" + id + " > .fluent > .probe", id !== "a", false, spacing[id]);
    await verify("#popup" + id + " .probe", id !== "a", true, spacing[id]);
    assert(await popup.evaluate(el => window.original === el));
    if (id === other) {
      await page.keyboard.press("Escape");
      await popup.waitFor({ state: "detached" });
      await page.waitForFunction(id => document.activeElement.id === "trigger" + id, id);
    }
    await page.evaluate(id => window["dispose" + id](), id);
    await popup.waitFor({ state: "detached" });
    assert.deepEqual(await snapshot(), initial);
  }
  await page.waitForFunction(() => !document.querySelector("[data-base-ui-portal],[data-apvee-section],style[id*='fui-FluentProvider']"));
  assert.deepEqual(errors, []);
  console.log(engine, browser.version(), "React", await page.evaluate(() => window.version), "removed", first, "first");
  await page.close();
}

try {
  await checkOrdinaryDirections();
  await check("a");
  await check("b");
} finally {
  await browser.close();
}
