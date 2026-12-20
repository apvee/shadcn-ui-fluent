import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import { cn } from "cn";
import type { Browser, Page } from "playwright";
import { layoutFixture, withProvider } from "../fixtures/layout-fixture.ts";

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
    <div data-slot="${slot}-header"><h2 data-slot="${slot}-title" class="text-base font-medium ${slot === "dialog" ? "leading-none" : ""}">First<br>Second</h2></div>
    <div>Body</div>
    <div data-slot="${slot}-footer" class="${cn("-mx-4 -mb-4 flex gap-2 rounded-b-xl border-t p-4", footer)}"><button>Save</button></div>
    ${slot === "dialog" ? '<button data-slot="dialog-close" class="absolute top-2 right-2 size-7">×</button>' : ""}
  </div>`;
}

const surfaces = card("default") + card("sm") + dialog("dialog") + dialog("alert-dialog");
const html = `<main class="fluent">
  <section>${surfaces}</section>
  <section data-token-boundary style="--spacing:5px;--spacingHorizontalM:17px;--spacingVerticalM:13px">
    ${surfaces}
  </section>
  <aside>${card("default", "", true)}${card("sm", "", true)}</aside>
  <article>
    ${card("default", "[--card-spacing:19px] rounded-none")}
    ${dialog("dialog", "md:p-5 md:gap-6", "md:p-0 md:m-0")}
  </article>
  <nav>${card("default", "md:rounded-none md:py-6 md:gap-5")}${card("sm")}</nav>
  <div data-slot="custom-dialog-content" class="p-4 gap-4"></div>
  <div data-slot="popover-content"></div>
  <div data-slot="hover-card-content"></div>
  <div data-slot="tooltip-content"></div>
  <div data-slot="drawer-popup" data-swipe-direction="down" class="data-[swipe-direction=down]:rounded-t-xl rounded-b-sm"></div>
  <div data-slot="drawer-popup" data-swipe-direction="down" class="data-[swipe-direction=down]:rounded-t-sm"></div>
  <div id="custom-card" data-slot="card" class="rounded-xl">
    <div data-slot="card-header" class="rounded-t-xl md:rounded-none"></div>
    <div class="rounded-t-xl"></div>
  </div>
  <footer data-slot="dialog-footer" class="flex items-center">
    <button class="group/button h-6">XS</button><button class="group/button h-7">Small</button>
    <button class="group/button h-8">Default</button><button class="group/button h-9">Large</button>
  </footer>
  <div data-slot="sheet-content" class="relative">
    <div data-slot="sheet-header" class="p-4">Title</div>
    <button data-slot="sheet-close" class="absolute top-3 right-3 size-7">×</button>
  </div>
  <div data-slot="marker" data-variant="separator" class="before:me-1 after:ms-1" style="--spacing:5px"></div>
  <div data-slot="marker" data-variant="separator" class="before:me-0 after:ms-0"></div>
  <fieldset><legend>Title</legend><div data-slot="questionnaire-description">Details</div></fieldset>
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

test("Card and dialog footers keep the v0.9 insets without a dividing line", async () => {
  const geometry = await page.locator("section > div").evaluateAll(roots => roots.map(root => {
    const [header, body, footer] = root.children;
    const rect = root.getBoundingClientRect();
    const footerBox = footer.getBoundingClientRect();
    const action = footer.firstElementChild!.getBoundingClientRect();
    const border = root.clientLeft;
    return [
      header.getBoundingClientRect().top - rect.top - border,
      body.getBoundingClientRect().top - header.getBoundingClientRect().bottom,
      footerBox.top - body.getBoundingClientRect().bottom,
      footer.clientTop, action.top - footerBox.top - footer.clientTop,
      rect.bottom - action.bottom - border,
      parseFloat(getComputedStyle(body).paddingLeft) + body.getBoundingClientRect().left - rect.left - border,
      action.left - rect.left - border,
    ];
  }));
  // v0.9 uses the same spacing as Nova except for the 24px AlertDialog
  // surface, whose footer is inset and has no additional padding.
  const plain = (px: number) => [px, px, px, 0, px, px, px, px];
  const alert = (gap: number) => [24, gap, gap, 0, 0, 24, 24, 24];
  assert.deepEqual(geometry, [
    plain(16), plain(12), plain(16), alert(16),
    plain(20), plain(15), plain(20), alert(20),
  ]);
});

test("AlertDialog titles keep the v0.9 hierarchy above standard Dialog titles", async () => {
  const titles = await page.locator("section:first-child h2").evaluateAll(nodes => nodes.map(node => {
    const style = getComputedStyle(node);
    return [style.fontSize, style.lineHeight, style.fontWeight];
  }));
  assert.deepEqual(titles, [["16px", "16px", "500"], ["20px", "28px", "600"]]);
});

test("Card, image and dialog corners resolve independently through rounded utilities", async () => {
  const radii = await page.locator("section:first-child > div, aside > div, article > [data-slot=card]").evaluateAll(roots =>
    roots.map(root => [getComputedStyle(root).borderTopLeftRadius,
      getComputedStyle(root.firstElementChild!).borderTopLeftRadius,
      getComputedStyle(root.children[2]).borderBottomRightRadius]));
  // Nova's inline radius scale can round the Fluent 12px corner to 11.2px.
  // All child corners should still follow the same scale.
  const xl = radii[0][0];
  assert.ok(Math.abs(parseFloat(xl) - 12) < 1, xl);
  assert.deepEqual(radii, [
    [xl, xl, xl], [xl, xl, xl],
    [xl, "0px", xl], [xl, "0px", xl],
    [xl, xl, xl], [xl, xl, xl],
    ["0px", xl, xl],
  ]);
  assert.deepEqual(await page.locator("aside > div").evaluateAll(cards =>
    cards.map(card => getComputedStyle(card).paddingTop)), ["0px", "0px"]);
});

test("Dialog footers reach the edges while AlertDialog keeps its inset and action sizes", async () => {
  const offsets = await page.locator("section [data-slot$=dialog-footer]").evaluateAll(footers => footers.map(footer => {
    const root = footer.parentElement!;
    const rect = root.getBoundingClientRect();
    const box = footer.getBoundingClientRect();
    return [box.left - rect.left - root.clientLeft, rect.bottom - box.bottom - root.clientTop];
  }));
  assert.deepEqual(offsets, [[0, 0], [24, 24], [0, 0], [24, 24]]);
  assert.deepEqual(await page.locator("footer button").evaluateAll(buttons =>
    buttons.map(button => button.getBoundingClientRect().height)), [24, 28, 32, 36]);
});

test("Drawer keeps stock and custom rounding on the free edge", async () => {
  const [stock, custom] = await page.locator("[data-slot=drawer-popup]").evaluateAll(drawers =>
    drawers.map(drawer => parseFloat(getComputedStyle(drawer).borderTopLeftRadius)));
  assert.ok(Math.abs(stock - 12) < 1 && Math.abs(custom - 4) < 1);
});

test("Card and Drawer leave unrelated corners and responsive replacements intact", async () => {
  const xl = await page.locator("#custom-card").evaluate(el => getComputedStyle(el).borderTopLeftRadius);
  assert.deepEqual(await page.locator("#custom-card > div").evaluateAll(nodes =>
    nodes.map(el => getComputedStyle(el).borderTopLeftRadius)), ["0px", xl]);
  const [stock, custom] = await page.locator("[data-slot=drawer-popup]").evaluateAll(([first, second]) =>
    [getComputedStyle(first).borderBottomLeftRadius, getComputedStyle(second).borderTopLeftRadius]);
  assert.equal(stock, custom);
});

test("Card footer and questionnaire do not introduce implicit spacing", async () => {
  const gaps = await page.locator("section [data-slot=card-footer]").evaluateAll(footers =>
    footers.map(footer => [getComputedStyle(footer).rowGap, getComputedStyle(footer).columnGap]));
  assert.deepEqual(gaps, Array(4).fill(["normal", "normal"]));
  assert.equal(await page.locator("[data-slot=questionnaire-description]").evaluate(el => getComputedStyle(el).marginTop), "0px");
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

test("Marker supports logical margins and zero spacing in RTL", async () => {
  for (const dir of ["ltr", "rtl"]) {
    const margins = await page.locator("[data-slot=marker]").evaluateAll((markers, dir) => markers.map(marker => {
      marker.setAttribute("dir", dir);
      return [getComputedStyle(marker, "::before").marginInlineEnd, getComputedStyle(marker, "::after").marginInlineStart];
    }), dir);
    assert.deepEqual(margins, [["5px", "5px"], ["0px", "0px"]]);
  }
});

test("Dialog and Sheet close controls keep stock top and trailing offsets in both directions", async () => {
  for (const dir of ["ltr", "rtl"]) {
    const offsets = await page.locator("section [data-slot=dialog-content], [data-slot=sheet-content]").evaluateAll((roots, dir) =>
      roots.map(root => {
        root.setAttribute("dir", dir);
        const box = root.getBoundingClientRect();
        const close = root.lastElementChild!.getBoundingClientRect();
        const end = dir === "rtl" ? close.left - box.left : box.right - close.right;
        return [close.top - box.top - root.clientTop, end - root.clientLeft];
      }), dir);
    assert.deepEqual(offsets, [[8, 8], [10, 10], [12, 12]], dir);
  }
});

test("forced colors give every floating surface a visible edge", async () => {
  const surfaces = page.locator("section:first-child [data-slot$=dialog-content], [data-slot=popover-content], [data-slot=hover-card-content], [data-slot=tooltip-content]");
  const borders = () => surfaces.evaluateAll(roots => roots.map(root => root.clientTop));
  assert.deepEqual(await borders(), [0, 1, 0, 0, 0]);
  await page.emulateMedia({ forcedColors: "active" });
  if (await page.evaluate(() => matchMedia("(forced-colors: active)").matches)) {
    assert.deepEqual(await borders(), [1, 1, 1, 1, 1]);
    assert.ok(await surfaces.evaluateAll(roots => roots.every(root => {
      const style = getComputedStyle(root);
      return style.borderTopColor !== style.backgroundColor && style.borderTopColor !== "rgba(0, 0, 0, 0)";
    })));
  }
});
