import assert from "node:assert/strict";
import { test } from "node:test";
import { layoutFixture, withProvider } from "./layout-fixture.ts";

const markup = `
  <div id="layout" class="grid gap-2 p-3 -mt-8 h-8"></div>
  <div id="explicit" class="grid gap-x-(--space-x-sm) gap-y-(--space-y-sm)"></div>
  <button id="icon-sm" data-slot="button" class="group/button size-7">+</button>
  <button id="icon-lg" data-slot="button" class="group/button size-9">+</button>
  <div role="menu" id="other" class="p-1">
    <div role="menuitem" class="px-1.5"></div><div role="menuitem" class="px-1.5"></div>
  </div>
  <div id="option" data-slot="select-item" class="pl-1.5 pr-8 md:pl-5"></div>
  <div id="options" data-slot="select-group" class="p-1"></div>
  <div id="scale" class="rounded-4xl"></div>
  <div id="pill" class="rounded-full"></div>
  <button id="prev" data-slot="carousel-previous" class="border-border rounded-full"></button>
  <button id="next" data-slot="carousel-next" class="border-border rounded-none"></button>
  <div data-slot="toast" id="root-toast" class="rounded-2xl"></div>
  <button id="small" class="group/button inline-flex gap-1 px-2.5 h-7">Small</button>
  <button id="medium" class="group/button inline-flex gap-1.5 px-2.5 h-8">Medium</button>
  <button id="large" class="group/button inline-flex gap-1.5 px-2.5 h-9">Large</button>
  <button id="override" class="group/button h-9 px-2.5 pl-6 md:h-12 md:pr-5">Custom</button>
  <div id="badge" data-slot="badge" class="rounded-4xl px-2">Tag</div>
  <div data-slot="progress"><div id="track" data-slot="progress-track" class="rounded-full bg-muted">
    <div id="bar" data-slot="progress-indicator" class="bg-primary"></div>
  </div></div>
  <div id="toast" data-slot="toast-content" class="flex p-4 gap-3"><div class="flex flex-col gap-1"></div></div>
  <div id="popup" data-slot="popover-content" class="p-2.5"></div>
  <div id="tip" data-slot="tooltip-content" class="px-3 py-1.5"></div>
  <div id="alert" data-slot="alert" class="px-2.5 py-2"></div>
  <div id="menu" data-slot="dropdown-menu-content" role="menu"><div role="menuitem" data-slot="dropdown-menu-item" class="px-1.5 py-1"></div>
    <div role="menuitem" data-slot="dropdown-menu-item" class="px-1.5 py-1"></div></div>
`;

test("Numeric spacing follows the Fluent axes while structural sizes and explicit aliases remain independent", async t => {
  const { browser, css } = await layoutFixture(markup);
  t.after(() => browser.close());
  const page = await browser.newPage();
  await page.setContent(`<!doctype html><style>${css}</style>${withProvider('<main class="fluent">' + markup + '</main>')}`);
  const measure = () => page.evaluate(() => {
    const read = (selector: string) => getComputedStyle(document.querySelector(selector)!);
    return {
      buttons: ["#small", "#medium", "#large", "#override"].map(id => {
        const s = read(id);
        return [s.height, s.paddingLeft, s.paddingRight, s.columnGap];
      }),
      icons: ["#icon-sm", "#icon-lg"].map(id => [read(id).width, read(id).height]),
      other: [read("#other").padding, read("#other > div").paddingLeft, read("#other > div + div").marginTop],
      option: read("#option").paddingInline,
      options: read("#options").padding,
      pill: read("#pill").borderTopLeftRadius,
      corners: ["#scale", "#badge", "#track", "#prev", "#next", "#bar", "#root-toast"].map(id => read(id).borderTopLeftRadius),
      padding: ["#toast", "#popup", "#tip", "#alert"].map(id => read(id).padding),
      gaps: [read("#toast").columnGap, read("#toast > div").rowGap, read("#menu > div").paddingLeft,
        read("#menu > div + div").marginTop],
      layout: [read("#layout").gap, read("#layout").padding, read("#layout").marginTop, read("#layout").height,
        read("#explicit").columnGap, read("#explicit").rowGap],
    };
  });
  const first = await measure();
  assert.deepEqual(first.buttons, [
    ["28px", "10px", "10px", "4px"], ["32px", "10px", "10px", "6px"],
    ["36px", "10px", "10px", "6px"], ["48px", "24px", "20px", "normal"],
  ]);
  assert.deepEqual(first.icons, [["28px", "28px"], ["36px", "36px"]]);
  assert.deepEqual(first.corners, ["32px", "32px", first.pill, first.pill, "0px", "0px", "16px"]);
  assert.deepEqual(first.padding, ["16px", "10px", "6px 12px", "8px 10px"]);
  assert.deepEqual(first.gaps, ["12px", "4px", "6px", "0px"]);
  await page.evaluate(() => {
    document.documentElement.style.fontSize = "20px";
    document.querySelector("main")!.style.cssText = "--spacingHorizontalXS:5px;--spacingVerticalXS:7px;--spacingHorizontalS:11px;--spacingVerticalS:13px;--spacingHorizontalM:15px;--spacingVerticalM:17px";
  });
  const custom = await measure();
  const typed = await page.evaluate(() => CSS.supports("scale", "calc(1px/1px)"));
  assert.deepEqual(custom.layout, typed ? ["16.25px 13.75px", "21.25px 18.75px", "-40px", "42.5px", "11px", "13px"] : ["10px", "15px", "-40px", "40px", "11px", "13px"]);
  assert.deepEqual(custom.other, typed ? ["8.75px 6.25px", "7.5px", "0px"] : ["5px", "7.5px", "0px"]);
  assert.equal(custom.option, "25px 40px");
  assert.equal(custom.options, typed ? "8.75px 6.25px" : "5px");
  assert.equal(custom.buttons[1][1], "12.5px");
  assert.equal(custom.padding[0], "20px");
  assert.equal(custom.padding[3], typed ? "16.25px 12.5px" : "10px 12.5px");
});

test("an explicit button height never selects a different padding, font or variant", async t => {
  const buttons = ["h-7", "h-[28px]", "h-8", "h-9", "h-[36px]"].map(height =>
    `<button data-slot="button" class="group/button inline-flex gap-1.5 px-2.5 font-medium text-sm ${height}">Save</button>`
  ).join("");
  const { browser, css } = await layoutFixture(buttons);
  t.after(() => browser.close());
  const page = await browser.newPage();
  await page.setContent(`<!doctype html><style>${css}</style>${withProvider('<main class="fluent">' + buttons + '</main>')}`);
  const sizes = await page.locator("button").evaluateAll(nodes => nodes.map(node => {
    const s = getComputedStyle(node);
    return [s.height, s.paddingInlineStart, s.columnGap, s.fontSize, s.fontWeight];
  }));
  assert.deepEqual(sizes, [28, 28, 32, 36, 36].map(h => [h + "px", "10px", "6px", "14px", "600"]));
});

test("a narrow card can scroll to the last day and questionnaire actions never overlap", async t => {
  const fixture = `<main class="fluent" style="width:220px">
    <div data-slot="card" class="overflow-hidden">
      <div data-slot="card-content"><div data-slot="calendar" style="width:500px">31</div></div>
    </div>
    <div data-slot="questionnaire-actions" class="grid grid-cols-[minmax(0,1fr)_auto_auto] gap-2">
      <button type="reset" style="width:110px">Reset</button>
      <button class="col-start-1 row-start-1" style="width:80px">Previous</button>
      <button class="col-start-3 row-start-1" style="width:60px">Next</button>
    </div>
  </main>`;
  const { browser, css } = await layoutFixture(fixture);
  t.after(() => browser.close());
  const page = await browser.newPage();
  await page.setContent(`<!doctype html><style>${css}</style>${withProvider(fixture)}`);
  for (const dir of ["ltr", "rtl"]) {
    const actual = await page.evaluate(dir => {
      document.querySelector("main")!.dir = dir;
      const body = document.querySelector<HTMLElement>("[data-slot=card-content]")!;
      const boxes = Array.from(document.querySelectorAll("button"), button => button.getBoundingClientRect());
      const overlap = boxes.some((a, i) => boxes.slice(i + 1).some(b =>
        a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom));
      return [getComputedStyle(body).overflowX, body.scrollWidth > body.clientWidth, overlap];
    }, dir);
    assert.deepEqual(actual, ["auto", true, false]);
  }
});
