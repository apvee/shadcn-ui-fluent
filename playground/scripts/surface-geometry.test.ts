import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import { cn } from "cn";
import type { Browser, Page } from "playwright";
import { layoutFixture, withProvider } from "./layout-fixture.ts";

// Retain Nova's variants, including those that survive consumer overrides.
function card(size: string, extra = "", images = false) {
  const classes = cn("flex flex-col gap-(--card-spacing) rounded-xl py-(--card-spacing) [--card-spacing:--spacing(4)] has-data-[slot=card-footer]:pb-0 has-[>img:first-child]:pt-0 data-[size=sm]:[--card-spacing:--spacing(3)] data-[size=sm]:has-data-[slot=card-footer]:pb-0 *:[img:first-child]:rounded-t-xl *:[img:last-child]:rounded-b-xl", extra);
  return `<div data-slot="card" data-size="${size}" class="${classes}">
    ${images ? "<img>" : '<div data-slot="card-header" class="rounded-t-xl px-(--card-spacing)">Title</div>'}
    <div data-slot="card-content" class="px-(--card-spacing)">Body</div>
    ${images ? "<img>" : '<div data-slot="card-footer" class="flex rounded-b-xl border-t p-(--card-spacing)"><button>Save</button></div>'}
  </div>`;
}

function dialog(slot: string, extra = "", footer = "") {
  return `<div data-slot="${slot}-content" class="${cn("relative grid gap-4 rounded-xl p-4", extra)}">
    <div data-slot="${slot}-header"><h2 data-slot="${slot}-title" class="text-base">First<br>Second</h2></div>
    <div>Body</div>
    <div data-slot="${slot}-footer" class="${cn("-mx-4 -mb-4 flex gap-2 rounded-b-xl border-t p-4", footer)}"><button>Save</button></div>
    ${slot === "dialog" ? '<button data-slot="dialog-close" class="absolute top-2 right-2 size-7">×</button>' : ""}
  </div>`;
}

const surfaces = card("default") + card("sm") + dialog("dialog") + dialog("alert-dialog");
const html = `<main class="fluent">
  <section>${surfaces}</section>
  <section data-token-boundary style="--spacingHorizontalM:17px;--spacingVerticalM:13px;
    --spacingHorizontalS:11px;--spacingVerticalS:7px;--spacingHorizontalXXL:29px;--spacingVerticalXXL:23px">
    ${surfaces}
  </section>
  <aside>${card("default", "", true)}${card("sm", "", true)}</aside>
  <article>
    ${card("default", "[--card-spacing:19px] rounded-none")}
    ${dialog("dialog", "md:p-5 md:gap-6", "md:p-0 md:m-0")}
  </article>
  <nav>${card("default", "md:rounded-none md:py-6 md:gap-5")}${card("sm")}</nav>
  ${dialog("dialog", "p-5")}
  <div data-slot="custom-dialog-content" class="p-4 gap-4"></div>
  <div data-slot="drawer-popup" data-swipe-direction="down" class="data-[swipe-direction=down]:rounded-t-xl rounded-b-sm"></div>
  <div data-slot="drawer-popup" data-swipe-direction="down" class="data-[swipe-direction=down]:rounded-t-sm"></div>
  <div id="custom-card" data-slot="card" class="rounded-xl">
    <div data-slot="card-header" class="rounded-t-xl md:rounded-none"></div>
    <div class="rounded-t-xl"></div>
  </div>
  <footer data-slot="dialog-footer" class="flex items-center">
    <button class="group/button h-7">Small</button><button class="group/button h-9">Large</button>
  </footer>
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

test("Cards and dialogs use one vertical gap before actions and keep their insets on each axis", async () => {
  const geometry = await page.locator("section > div").evaluateAll(roots => roots.map(root => {
    const [header, body, footer] = root.children;
    const rect = root.getBoundingClientRect();
    const action = footer.firstElementChild!.getBoundingClientRect();
    const border = root.clientLeft;
    return [
      header.getBoundingClientRect().top - rect.top - border,
      body.getBoundingClientRect().top - header.getBoundingClientRect().bottom,
      action.top - body.getBoundingClientRect().bottom,
      rect.bottom - action.bottom - border,
      parseFloat(getComputedStyle(body).paddingLeft) + body.getBoundingClientRect().left - rect.left - border,
      action.left - rect.left - border,
    ];
  }));
  assert.deepEqual(geometry, [
    [12, 12, 12, 12, 12, 12], [8, 8, 8, 8, 8, 8],
    [24, 8, 8, 24, 24, 24], [24, 8, 8, 24, 24, 24],
    [13, 13, 13, 13, 17, 17], [7, 7, 7, 7, 11, 11],
    [23, 7, 7, 23, 29, 29], [23, 7, 7, 23, 29, 29],
  ]);
});

test("stock child corners follow each surface, including flush leading images and custom Card radii", async () => {
  const radii = await page.locator("section:first-child > div, aside > div, article > [data-slot=card]").evaluateAll(roots =>
    roots.map(root => [getComputedStyle(root).borderTopLeftRadius,
      getComputedStyle(root.firstElementChild!).borderTopLeftRadius,
      getComputedStyle(root.children[2]).borderBottomRightRadius]));
  assert.deepEqual(radii, [
    ["4px", "4px", "4px"], ["2px", "2px", "2px"],
    ["8px", "0px", "8px"], ["8px", "0px", "8px"],
    ["4px", "4px", "4px"], ["2px", "2px", "2px"],
    ["0px", "0px", "0px"],
  ]);
  assert.deepEqual(await page.locator("aside > div").evaluateAll(cards =>
    cards.map(card => getComputedStyle(card).paddingTop)), ["0px", "0px"]);
});

test("Dialog footers reach the surface edges and preserve small and large action sizes", async () => {
  const offsets = await page.locator("section [data-slot$=dialog-footer]").evaluateAll(footers => footers.map(footer => {
    const root = footer.parentElement!;
    const rect = root.getBoundingClientRect();
    const box = footer.getBoundingClientRect();
    return [box.left - rect.left - root.clientLeft, rect.bottom - box.bottom - root.clientTop];
  }));
  assert.deepEqual(offsets, [[0, 0], [0, 0], [0, 0], [0, 0]]);
  assert.deepEqual(await page.locator("footer button").evaluateAll(buttons =>
    buttons.map(button => button.getBoundingClientRect().height)), [24, 40]);
});

test("Drawer keeps square corners on the free edge", async () => {
  assert.deepEqual(await page.locator("[data-slot=drawer-popup]").evaluateAll(drawers =>
    drawers.map(drawer => getComputedStyle(drawer).borderTopLeftRadius)), ["0px", "4px"]);
});

test("Card and Drawer leave unrelated corners and responsive replacements intact", async () => {
  assert.deepEqual(await page.locator("#custom-card > div").evaluateAll(nodes =>
    nodes.map(el => getComputedStyle(el).borderTopLeftRadius)), ["0px", "8px"]);
  assert.equal(await page.locator("[data-slot=drawer-popup]").first().evaluate(el =>
    getComputedStyle(el).borderBottomLeftRadius), "4px");
});

test("Card footer gaps follow the Card size and both custom spacing axes", async () => {
  const gaps = await page.locator("section [data-slot=card-footer]").evaluateAll(footers =>
    footers.map(footer => [getComputedStyle(footer).rowGap, getComputedStyle(footer).columnGap]));
  assert.deepEqual(gaps, [["12px", "12px"], ["8px", "8px"], ["13px", "17px"], ["7px", "11px"]]);
});

test("consumer spacing and responsive overrides still win", async () => {
  const values = await page.locator("article > div").evaluateAll(([card, dialog]) => [
    getComputedStyle(card).paddingTop, getComputedStyle(card).rowGap, getComputedStyle(card.children[2]).paddingLeft,
    getComputedStyle(dialog).paddingTop, getComputedStyle(dialog).rowGap,
    getComputedStyle(dialog.children[2]).paddingLeft, getComputedStyle(dialog.children[2]).marginBottom,
  ]);
  assert.deepEqual(values, ["19px", "19px", "19px", "20px", "24px", "0px", "0px"]);
  const responsive = await page.locator("nav > div").evaluateAll(([card, small]) => {
    (small as HTMLElement).style.setProperty("--card-spacing", "15px");
    return [getComputedStyle(card).borderRadius, getComputedStyle(card).paddingTop, getComputedStyle(card).rowGap,
      getComputedStyle(small).paddingTop, getComputedStyle(small.children[1]).paddingLeft];
  });
  assert.deepEqual(responsive, ["0px", "24px", "20px", "15px", "15px"]);
  assert.equal(await page.locator("[data-slot=custom-dialog-content]").evaluate(el => getComputedStyle(el).paddingTop), "16px");
});

test("Dialog close targets align with the first title line at enlarged root sizes", async () => {
  for (const rem of [16, 20, 32]) {
    const offsets = await page.locator("[data-slot=dialog-content]").evaluateAll((dialogs, rem) => {
      document.documentElement.style.fontSize = rem + "px";
      return dialogs.map(dialog => {
        const title = dialog.querySelector("h2")!;
        const close = dialog.lastElementChild!.getBoundingClientRect();
        return close.top + close.height / 2 - title.getBoundingClientRect().top - parseFloat(getComputedStyle(title).lineHeight) / 2;
      });
    }, rem);
    assert.deepEqual(offsets, [0, 0, 0, 0], rem + "px");
  }
});
