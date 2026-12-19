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

function groupEdges(page) {
  return page.locator("#a [data-slot=button-group] > :first-child").evaluateAll(nodes =>
    nodes.map(node => {
      const style = getComputedStyle(node);
      return [style.direction, style.borderTopLeftRadius, style.borderTopRightRadius];
    }));
}

function spinnerFrames(page) {
  return page.locator("#a [data-slot=spinner]").evaluate(el =>
    el.getAnimations().map(anim => anim.effect.getKeyframes().length));
}

// Measure stock Nova outside .fluent with the same radius and compiled utilities.
async function measureNova() {
  const page = await browser.newPage();
  await page.setContent(`<!doctype html><main dir="rtl" lang="en" style="--radius:8px"><div id="a" data-mount></div></main>`);
  await page.addStyleTag({ content: await readFile(join(out, "compiled.css"), "utf8") });
  await page.addScriptTag({ content: js, type: "module" });
  await page.locator("#triggera").waitFor();
  await page.evaluate(() => document.querySelectorAll(".fluent").forEach(el => el.classList.remove("fluent")));
  const result = {
    edges: await groupEdges(page),
    frames: await spinnerFrames(page),
    cursor: await page.locator("#triggera").evaluate(el => getComputedStyle(el).cursor),
  };
  assert.deepEqual(result.edges, [["rtl", "8px", "0px"], ["ltr", "8px", "0px"]]);
  assert.deepEqual(result.frames, [2]);
  assert.equal(result.cursor, "default");
  await page.close();
  return result;
}

async function check(first, nova) {
  const page = await browser.newPage({ viewport: { width: 1573, height: 1489 } });
  page.setDefaultTimeout(5000);
  const errors = [];
  page.on("pageerror", error => errors.push(error.message));
  await page.route("**/*", route => route.abort());
  const hostMode = first === "a" ? "dark" : "light";
  await page.setContent(`<!doctype html><html class="${hostMode}"><head><style>
    :root {color-scheme:${hostMode};--primary:magenta;--spacing:8px;--tw-translate-x:43px;--animate-spin:none}
    body {background:linen;margin:17px;font:18px Georgia}
    #widget {animation:spin 4s -2s linear paused both}
    @keyframes spin {from{opacity:0.1}to{opacity:0.5}}
    @layer host {${hostRules}}
    </style></head><body>
    <button id="native" class="flex p-4">Native</button>
    <div id="widget">External</div>
    <div class="fluent *:m-4" id="other"><button data-slot="button" class="bg-primary">Unrelated</button><span></span></div>
    <div id="nova" class="bg-primary p-4">Nova</div>
    <div id="a"></div><div id="b"></div>
    </body></html>`);
  const snapshot = () => page.evaluate(() => {
    const properties = ["cursor", "display", "margin", "padding", "background-color", "color", "color-scheme", "font-family", "font-size",
      "line-height", "border-radius", "box-sizing", "opacity", "--primary", "--spacing", "--tw-translate-x", "--animate-spin"];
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
  const verify = async (selector, dark, external) => {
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
    const [token, actual, expected] = await probe.evaluate(el => {
      const error = el.querySelector('[role="alert"][data-slot="field-error"]');
      const reference = document.createElement("span");
      reference.style.color = "var(--colorPaletteRedForeground1)";
      el.append(reference);
      const colors = [getComputedStyle(el).getPropertyValue("--colorPaletteRedForeground1").trim(),
        getComputedStyle(error).color, getComputedStyle(reference).color];
      reference.remove();
      return colors;
    });
    assert.equal(token, (dark ? webDarkTheme : webLightTheme).colorPaletteRedForeground1, selector);
    assert.equal(actual, expected, selector);
  };
  await verify("#a > .fluent > .probe", true, false);
  await verify("#nested .probe", false, false);
  // The outer margin utility must stop at a nested section, even as a direct child.
  const nested = page.locator("#nested > [data-apvee-section]:first-child");
  assert.equal(await nested.evaluate(el => getComputedStyle(el).margin), "0px");
  assert.equal(await page.locator("#nested > span").evaluate(el => getComputedStyle(el).margin), "16px");
  await verify("#b .probe", false, false);
  assert.deepEqual(await groupEdges(page), nova.edges);
  const button = await page.locator("#b .fui-FluentProvider > [data-slot=button]").evaluate(el => {
    const style = getComputedStyle(el);
    return [style.backgroundColor, style.height, style.borderRadius, style.fontFamily.includes("Segoe"), el.id.includes("part-b-")];
  });
  assert.deepEqual(button, ["rgb(69, 103, 137)", "32px", "8px", true, true]);
  assert.deepEqual(await spinnerFrames(page), nova.frames);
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
    assert.ok(await trigger.evaluate(el => el.hasAttribute("data-fui-focus-visible") && el.matches(":focus-visible")), id);
    await page.keyboard.press("Enter");
    await popup.waitFor();
    await verify("#popup" + id + " .probe", id === "a", true);
    const style = await popup.evaluate(el => {
      window.original = el;
      const style = getComputedStyle(el);
      return [style.width, style.fontFamily.includes("Segoe"), style.getPropertyValue("--primary").trim()];
    });
    assert.deepEqual(style, ["288px", true, id === "a" ? "#ab3456" : "#456789"]);
    const ids = await page.locator("[id]").evaluateAll(els => els.map(el => el.id));
    assert.equal(new Set(ids).size, ids.length, JSON.stringify(ids));
    await page.evaluate(id => window["flip" + id](), id);
    await verify("#" + id + " > .fluent > .probe", id !== "a", false);
    await verify("#popup" + id + " .probe", id !== "a", true);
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
  const nova = await measureNova();
  await check("a", nova);
  await check("b", nova);
} finally {
  await browser.close();
}
