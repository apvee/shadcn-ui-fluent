import assert from "node:assert/strict";
import { after, before, beforeEach, test } from "node:test";
import { build } from "vite";
import type { Browser, Page } from "playwright";
import { layoutFixture, withProvider } from "./layout-fixture.ts";

// Keep Nova's physical utilities and parent variants in the compiled fixture.
function addon(edge: "start" | "end", child: string) {
  const classes = edge === "start"
    ? "pl-2 has-[>button]:ml-[-0.3rem] has-[>kbd]:ml-[-0.15rem]"
    : "pr-2 has-[>button]:mr-[-0.3rem] has-[>kbd]:mr-[-0.15rem]";
  return `<div data-slot="input-group-addon" data-align="inline-${edge}" class="flex ${classes}">${child}</div>`;
}

function group(start: string, end: string) {
  return `<div data-slot="input-group" class="flex h-8 rounded-lg border has-[>[data-align=inline-start]]:[&>input]:pl-1.5 has-[>[data-align=inline-end]]:[&>input]:pr-1.5">
    ${start && addon("start", start)}
    <input data-slot="input-group-control" class="w-full min-w-0 flex-1 border-0 px-2.5">
    ${end && addon("end", end)}
  </div>`;
}

const button = '<button data-slot="input-group-button" aria-haspopup="listbox" class="inline-flex items-center justify-center size-6"><svg class="pointer-events-none size-4"></svg></button>';
// Compare insets independently of the scoped default monospace stack.
const key = '<kbd style="font-family:monospace">K</kbd>';
const groups = group(button, "") + group("", button) + group(key, key) + group("<svg></svg>", "");
const nativeSelect = `
  <div data-slot="native-select-wrapper" class="relative">
    <select data-slot="native-select" data-size="default" class="pl-2.5 pr-8"></select>
    <svg data-slot="native-select-icon" class="absolute right-2.5 size-4"></svg>
  </div>`;
const controls = `
  <button data-slot="select-trigger" data-size="default" class="pl-2.5 pr-2">
    <svg class="pointer-events-none size-4"></svg>
  </button>
  <textarea data-slot="textarea" class="px-2.5 py-2 min-h-16 md:py-[11px]"></textarea>
  <span data-slot="checkbox" class="flex size-4 rounded-[4px]" aria-checked="mixed">
    <span data-slot="checkbox-indicator"></span>
  </span>
  <span data-slot="questionnaire-choice" data-type="checkbox">
    <span data-slot="questionnaire-choice-indicator" class="rounded-[4px]">
      <svg data-slot="questionnaire-choice-indicator-check" class="size-3.5"></svg>
    </span>
  </span>
  <span data-slot="checkbox" class="rounded-[4px] md:rounded-none"></span>
  ${["default", "sm"].map(size => `
    <span data-slot="switch" data-size="${size}" class="inline-flex items-center group/switch border data-[size=default]:w-[32px] data-[size=default]:h-[18.4px] data-[size=sm]:w-[24px] data-[size=sm]:h-[14px]">
      <span data-slot="switch-thumb" class="group-data-[size=default]/switch:size-4 group-data-[size=sm]/switch:size-3 data-checked:translate-x-[calc(100%-2px)]"></span>
    </span>`).join("")}
  <div data-slot="slider">
    <div data-base-ui-slider-control data-orientation="horizontal" class="relative flex items-center">
      <div data-slot="slider-track" class="w-full h-1"></div>
      <span data-slot="slider-thumb" style="position:absolute;left:50%;top:50%;translate:-50% -50%"
        class="block border size-3 md:size-[17px] after:absolute after:-inset-2"></span>
    </div>
  </div>`;
const fixture = `<section>${groups}${nativeSelect}</section><article>${controls}</article>`;
const html = `<main class="fluent" data-token-boundary style="--spacingHorizontalSNudge:7px;--spacingHorizontalS:11px;--spacingVerticalS:5px">
  ${fixture}
  <div id="custom" data-slot="input-group-addon" data-align="inline-start"
    class="pl-2 pr-4 md:pr-6 mr-2 has-[>button]:ml-[-0.3rem]">${button}</div>
  <div id="responsive" data-slot="input-group-addon" data-align="inline-start" class="pl-0 md:pl-2"></div>
  <div id="logical" data-slot="input-group-addon" data-align="inline-start" class="pl-2 md:ps-4"></div>
</main><aside>${fixture}</aside>`;
let browser: Browser;
let page: Page;
before(async () => {
  const setup = await layoutFixture(html);
  browser = setup.browser;
  page = await browser.newPage();
  // Exercise Vite’s production CSS transform, which can lower :dir() to :lang().
  const output = await build({
    configFile: false,
    logLevel: "silent",
    plugins: [{
      name: "field-fixture",
      resolveId: id => id === "field.css" ? id : null,
      load: id => id === "field.css" ? setup.css : null,
    }],
    build: { write: false, rolldownOptions: { input: "field.css" } },
  });
  assert.ok("output" in output);
  const css = output.output.find(item => item.fileName.endsWith(".css"));
  assert.ok(css?.type === "asset");
  await page.setContent(`<!doctype html><style>${css.source}</style>${withProvider(html)}`);
});
beforeEach(async () => {
  await page.evaluate(() => document.documentElement.style.removeProperty("--spacing"));
});
after(async () => { await browser?.close(); });

test("inline add-ons and native selects mirror Nova's physical insets only in RTL", async () => {
  const edges = (scope: string, dir: string, lang: string) => page.locator(`${scope} section`).evaluate((root, { dir, lang }) => {
    root.setAttribute("dir", dir);
    root.setAttribute("lang", lang);
    // WebKit exposes used and computed negative margins at different subpixel precision.
    const margin = (value: string) => Number.parseFloat(value).toFixed(1);
    return Array.from(root.querySelectorAll("[data-align],input,select,svg.size-4"), node => {
      const s = getComputedStyle(node);
      return [s.paddingInlineStart, s.paddingInlineEnd, margin(s.marginInlineStart), margin(s.marginInlineEnd),
        s.insetInlineEnd, parseFloat(s.width)];
    });
  }, { dir, lang });
  const typed = await page.evaluate(() => CSS.supports("scale", "calc(1px/1px)"));
  for (const spacing of ["4px", "5px"]) {
    await page.evaluate(value => document.documentElement.style.setProperty("--spacing", value), spacing);
    for (const dir of ["ltr", "rtl"]) {
      // Oppose language and direction while keeping native font metrics identical.
      const lang = dir === "rtl" ? "en" : "ar";

      if (typed) {
        // Use an independent physical reference for the asymmetric padding.
        await page.locator("aside section").evaluate(root => {
          root.querySelectorAll<HTMLElement>("[data-align]").forEach(el => {
            el.style.paddingInline = el.dataset.align === "inline-start" ? "11px 0" : "0 11px";
          });
          root.querySelectorAll<HTMLElement>("input").forEach(el => {
            const start = el.parentElement!.querySelector('[data-align="inline-start"]');
            const end = el.parentElement!.querySelector('[data-align="inline-end"]');
            el.style.paddingInline = (start ? 7 : 10) + "px " + (end ? 7 : 10) + "px";
          });
          root.querySelector("select")!.style.paddingInline = "10px 32px";
        });
      }
      const expected = await edges("aside", "ltr", lang);
      const measured = await edges("main", dir, lang);
      assert.equal(measured.length, expected.length);
      for (const [i, row] of measured.entries()) {
        // Fractional margins can change the flex allocation by a fraction of a pixel.
        assert.ok(Math.abs(Number(row.at(-1)) - Number(expected[i].at(-1))) < 0.1, JSON.stringify({ dir, spacing, row, reference: expected[i] }));
        assert.deepEqual(row.slice(0, -1), expected[i].slice(0, -1), dir + " " + spacing);
      }
    }
  }
});

test("stock dimensions, arbitrary values and responsive replacements survive the Fluent scope", async () => {
  const metrics = (scope: string) => page.locator(`${scope} article :is([data-slot],svg,[data-base-ui-slider-control]):not([data-slot=checkbox-indicator],[data-slot=switch-thumb])`)
    .evaluateAll(nodes => nodes.map(node => {
      const s = getComputedStyle(node);
      return [node.getAttribute("data-slot"), s.padding, s.minHeight, s.borderRadius, s.width, s.height];
    }));
  for (const width of [640, 1024]) {
    await page.setViewportSize({ width, height: 640 });
    if (await page.evaluate(() => CSS.supports("scale", "calc(1px/1px)"))) {
      await page.locator("aside article button").evaluate(el => el.style.paddingRight = "11px");
      await page.locator("aside article textarea").evaluate(el => el.style.paddingBlock = matchMedia("(min-width: 48rem)").matches ? "" : "5px");
    }
    assert.deepEqual(await metrics("main"), await metrics("aside"));
  }
});

test("a mixed checkbox stays square when horizontal and vertical spacing differ", async () => {
  const size = await page.locator("main [data-slot=checkbox-indicator]").evaluate(node =>
    [node.clientWidth, node.clientHeight]);
  assert.deepEqual(size, [8, 8]);
});

test("an add-on leaves the consumer's opposite edge untouched", async () => {
  const step = await page.evaluate(() => CSS.supports("scale", "calc(1px/1px)")) ? "11px" : "8px";
  for (const width of [640, 1024]) {
    await page.setViewportSize({ width, height: 640 });
    assert.equal(await page.locator("#responsive").evaluate(el => getComputedStyle(el).paddingLeft),
      width < 768 ? "0px" : step);
    for (const dir of ["ltr", "rtl"]) {
      assert.equal(await page.locator("#logical").evaluate((el, dir) => {
        el.setAttribute("dir", dir);
        return getComputedStyle(el).paddingInlineStart;
      }, dir), width < 768 ? step : "16px");
      assert.deepEqual(await page.locator("#custom").evaluate((el, dir) => {
        el.setAttribute("dir", dir);
        const s = getComputedStyle(el);
        return [s.paddingRight, s.marginRight];
      }, dir), [width < 768 ? "16px" : "24px", step]);
    }
  }
});

test("the thumb stays on the switch track under text zoom in both directions", async () => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  for (const rem of [16, 20, 32]) {
    const sizes = await page.locator("main [data-slot=switch]").evaluateAll((switches, rem) => {
      document.documentElement.style.fontSize = rem + "px";
      return switches.flatMap(node => ["ltr", "rtl"].flatMap(dir => [false, true].map(checked => {
        node.setAttribute("dir", dir);
        node.toggleAttribute("data-checked", checked);
        const thumb = node.firstElementChild!;
        thumb.toggleAttribute("data-checked", checked);
        const box = node.getBoundingClientRect();
        const dot = thumb.getBoundingClientRect();
        const right = checked !== (dir === "rtl");
        return [dot.width, dot.height, box.height, right ? box.right - dot.right : dot.left - box.left];
      })));
    }, rem);
    for (const [width, height, track, inset] of sizes) {
      assert.equal(width, height);
      assert.ok(height > 0 && height <= track - 2);
      assert.equal(inset, 1);
    }
  }
});

test("the slider thumb retains Nova's extended hit area", async () => {
  await page.setViewportSize({ width: 640, height: 720 });
  await page.evaluate(() => document.documentElement.style.removeProperty("font-size"));
  const thumb = page.locator("main [data-slot=slider-thumb]");
  await thumb.scrollIntoViewIfNeeded();
  assert.ok(await thumb.evaluate(node => {
    const box = node.getBoundingClientRect();
    const x = box.left + box.width / 2;
    const y = box.top + box.height / 2;
    return [-11, 11].every(offset => document.elementFromPoint(x, y + offset) === node);
  }));
});
