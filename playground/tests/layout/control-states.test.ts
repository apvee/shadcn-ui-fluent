import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import type { Browser, Page } from "playwright";
import { layoutFixture, withProvider } from "../fixtures/layout-fixture.ts";

const spinner = '<svg data-slot="spinner" class="size-4 animate-spin" fill="none" stroke="currentColor"><path /></svg>';
const html = `<main class="fluent">
  <div data-slot="slider">
    <div data-slot="slider-track" class="bg-muted h-1"><div data-slot="slider-range" class="bg-primary"></div></div>
    <span data-slot="slider-thumb" class="block border border-ring bg-white size-3 rounded-full hover:ring-3"></span>
  </div>
  ${["unchecked", "checked"].map(state => `
    <button data-slot="switch" data-${state} class="inline-flex border border-transparent h-5 w-10 data-checked:bg-primary data-unchecked:bg-input dark:data-unchecked:bg-input/80 data-disabled:opacity-50">
      <span data-slot="switch-thumb" data-${state} class="block size-4 rounded-full bg-background dark:data-unchecked:bg-foreground dark:data-checked:bg-primary-foreground"></span>
    </button>`).join("")}
  <div data-slot="progress" data-indeterminate>
    <div data-slot="progress-track" class="flex rounded-full bg-muted h-1 overflow-hidden" style="width:300px">
      <div data-slot="progress-indicator" data-indeterminate class="bg-primary h-full"></div>
    </div>
  </div>
  ${spinner}<button data-slot="button" class="bg-primary">${spinner}</button>
  <div data-slot="scroll-area-thumb" class="bg-border"></div>
  <label data-slot="questionnaire-choice" class="flex border border-input data-checked:border-primary/40 data-invalid:border-destructive has-[>input:focus-visible]:border-ring">
    <input type="radio">
  </label>
</main>`;
let browser: Browser;
let page: Page;
before(async () => {
  const setup = await layoutFixture(html);
  browser = setup.browser;
  page = await browser.newPage();
  await page.setContent(`<!doctype html><style>${setup.css}</style>${withProvider(html)}`);
});
after(async () => { await browser?.close(); });

test("slider pairs the accent dot with the range and surrounds it with a surface ring", async () => {
  const slider = page.locator("[data-slot=slider]");
  await slider.hover();
  const result = await slider.evaluate(el => {
    const thumb = getComputedStyle(el.querySelector("[data-slot=slider-thumb]")!);
    const range = getComputedStyle(el.querySelector("[data-slot=slider-range]")!);
    return [thumb.backgroundColor, range.backgroundColor, thumb.boxShadow];
  });
  assert.deepEqual(result.slice(0, 2), ["rgb(17, 94, 163)", "rgb(17, 94, 163)"]);
  assert.ok(result[2].includes("rgb(255, 255, 255)") && result[2].includes("rgb(209, 209, 209)"));
  await page.mouse.move(800, 500);
});

test("switch distinguishes the outlined off state from the filled on state", async () => {
  const colors = await page.locator("[data-slot=switch]").evaluateAll(nodes => nodes.map(node => {
    const track = getComputedStyle(node);
    return [track.backgroundColor, track.borderTopColor, getComputedStyle(node.firstElementChild!).backgroundColor];
  }));
  assert.deepEqual(colors, [
    ["rgba(0, 0, 0, 0)", "rgb(97, 97, 97)", "rgb(97, 97, 97)"],
    ["rgb(15, 108, 189)", "rgba(0, 0, 0, 0)", "rgb(255, 255, 255)"],
  ]);
});

test("indeterminate progress traverses the track and pulses in place at reduced motion", async () => {
  const bar = page.locator("[data-slot=progress-indicator]");
  for (const reducedMotion of ["no-preference", "reduce"] as const) {
    await page.emulateMedia({ reducedMotion });
    const result = await bar.evaluate(node => {
      const css = getComputedStyle(node);
      const animation = node.getAnimations()[0];
      animation.pause();
      animation.currentTime = 1200;
      const track = node.parentElement!;
      const position = (dir: string) => {
        track.dir = dir;
        return Math.round(node.getBoundingClientRect().left - track.getBoundingClientRect().left);
      };
      return [css.width, css.animationDuration, css.backgroundImage.startsWith("linear-gradient"),
        position("ltr"), position("rtl"), Number(css.opacity)];
    });
    assert.deepEqual(result, reducedMotion === "reduce"
      ? ["300px", "3s", true, 0, 0, 0.84]
      : ["99px", "3s", true, 61, 140, 1]);
  }
});

test("spinner uses a changing brand arc and inverts it on primary surfaces", async () => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  const spinners = page.locator("svg");
  const [normal, inverted] = await spinners.evaluateAll(nodes => nodes.map(node => {
    const css = getComputedStyle(node);
    return { image: css.backgroundImage, duration: css.animationDuration, stroke: css.stroke, arc: getComputedStyle(node.querySelector("path")!).animationName };
  }));
  assert.ok(normal.image.includes("rgb(180, 214, 250)"));
  assert.equal(normal.stroke, "rgb(15, 108, 189)");
  assert.equal(normal.arc, "fluent-spinner-arc");
  assert.equal(normal.duration, "1.5s");
  assert.equal(inverted.stroke, "rgb(255, 255, 255)");
  await page.emulateMedia({ reducedMotion: "reduce" });
  assert.equal(await spinners.first().evaluate(el => getComputedStyle(el).animationDuration), "1.8s");
});

test("scroll thumb follows the provider overlay token", async () => {
  const thumb = page.locator("[data-slot=scroll-area-thumb]");
  assert.equal(await thumb.evaluate(el => getComputedStyle(el).backgroundColor), "rgba(0, 0, 0, 0.5)");
});

test("questionnaire choice uses standard strokes with invalid and disabled precedence", async () => {
  const choice = page.locator("[data-slot=questionnaire-choice]");
  const border = () => choice.evaluate(el => getComputedStyle(el).borderTopColor);
  assert.equal(await border(), "rgb(209, 209, 209)");
  await choice.hover();
  assert.equal(await border(), "rgb(199, 199, 199)");
  await choice.evaluate(el => el.setAttribute("data-checked", ""));
  assert.equal(await border(), "rgb(199, 199, 199)");
  await choice.evaluate(el => el.setAttribute("data-invalid", ""));
  assert.equal(await border(), "rgb(209, 52, 56)");
  await choice.evaluate(el => el.setAttribute("data-disabled", ""));
  assert.equal(await border(), "rgb(224, 224, 224)");
});
