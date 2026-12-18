import assert from "node:assert/strict";
import { after, before, beforeEach, test } from "node:test";
import { cn } from "cn";
import type { Browser, Page } from "playwright";
import { layoutFixture, withProvider } from "./layout-fixture.ts";

// Keep Nova's layout classes, including variants that survive cn() merging.
const head = "h-10 px-2 text-left align-middle font-medium whitespace-nowrap [&:has([role=checkbox])]:pr-0";
const cell = "p-2 align-middle whitespace-nowrap [&:has([role=checkbox])]:pr-0";
function table(density: string, padding: string, size?: string) {
  const classes = cn("peer relative flex size-4 shrink-0 items-center justify-center border after:absolute after:-inset-x-3 after:-inset-y-2", size);
  const checkbox = `<span role="checkbox" data-slot="checkbox" aria-checked="false" tabindex="0" class="${classes}"></span>`;
  return `<table data-slot="table" class="w-full ${density}">
    <thead data-slot="table-header"><tr data-slot="table-row">
      <th data-slot="table-head" class="${cn(head, padding)}">${checkbox}</th>
      <th data-slot="table-head" aria-sort="none" class="${cn(head, "md:h-12")}">
        <button data-slot="button" class="group/button inline-flex h-8 md:h-11">Name</button>
      </th>
    </tr></thead>
    <tbody data-slot="table-body"><tr data-slot="table-row">
      <td data-slot="table-cell" class="${cn(cell, padding)}">${checkbox}</td>
      <td data-slot="table-cell" class="${cn(cell, "md:py-3")}">Order</td>
    </tr></tbody>
  </table>`;
}

const tables = [
  table("", "p-4"), table("fluent-table-small", "pl-6"),
  table("fluent-table-extra-small", "p-0", "size-6"), table("fluent-table-small", ""),
].join("");
const menus = [
  ["context-menu-content", "min-w-36", "w-40 md:min-w-80"],
  ["menubar-content", "w-(--anchor-width) min-w-36", "w-48 md:min-w-56"],
  ["dropdown-menu-content", "w-(--anchor-width) min-w-32", "md:min-w-64"],
  ["context-menu-sub-content", "min-w-36", "w-40 md:min-w-52"],
  ["menubar-sub-content", "w-auto min-w-32", "md:min-w-56"],
  ["dropdown-menu-sub-content", "w-auto min-w-[96px]", "md:min-w-64"],
  ["select-content", "w-(--anchor-width) min-w-36", "md:min-w-52"],
  ["combobox-content", "w-(--anchor-width) max-w-(--available-width) min-w-[calc(var(--anchor-width)+--spacing(7))]", "md:min-w-64"],
].map(([slot, stock, custom]) =>
  `<div style="width:fit-content"><div data-slot="${slot}" class="${cn("p-1 overflow-x-hidden", stock, custom)}">Edit</div></div>`).join("");
const outside = `<aside class="md:fluent">
  <div data-slot="dialog-footer"><button class="group/button h-8 block">One<br>Two<br>Three</button></div>
  <div data-scope>
    <div data-slot="input-group" class="has-[>[data-align=inline-start]]:[&>input]:pl-1.5">
      <div data-slot="input-group-addon" data-align="inline-start" class="pl-2 md:ps-4"></div>
      <input data-slot="input-group-control" class="px-2.5">
    </div>
  </div>
</aside>`;
const directionProbe = `
  <div data-slot="button-group">
    <button data-slot="button" class="rounded-l-lg">One</button>
    <button data-slot="button" class="rounded-r-lg!">Two</button>
  </div>
  <div data-slot="breadcrumb-list">
    <span data-slot="breadcrumb-separator" class="[&>svg]:size-3.5"><svg></svg></span>
  </div>
  <div data-slot="table-head" class="text-left">Name</div>
`;
const html = `${tables}<section style="--anchor-width:96px">${menus}</section>
  <div dir="rtl" lang="en"><div id="direction" dir="ltr" lang="ar"><div class="fluent">${directionProbe}</div></div></div>`;

const manual = `<div dir="rtl"><div id="manual" class="fluent" dir="ltr">${directionProbe}</div></div>`;
let browser: Browser;
let page: Page;
before(async () => {
  const setup = await layoutFixture(html + outside);
  browser = setup.browser;
  page = await browser.newPage();
  await page.setContent(`<!doctype html><style>${setup.css}</style>${withProvider(`<main class="fluent">${html}</main>${outside}${manual}`)}`);
  await page.locator("[data-scope]").evaluate(root => root.classList.add("fluent"));
});
after(async () => { await browser?.close(); });
beforeEach(async () => {
  await page.evaluate(() => {
    document.documentElement.removeAttribute("dir");
    document.documentElement.style.removeProperty("font-size");
  });
});

test("an explicit direction on the first Fluent scope overrides the host", async () => {
  const panel = page.locator("#manual");
  const arrow = panel.locator("svg");
  assert.equal(await arrow.evaluate(el => getComputedStyle(el).scale), "none");
  await panel.evaluate(el => el.setAttribute("dir", "rtl"));
  assert.equal(await arrow.evaluate(el => getComputedStyle(el).scale), "-1 1");
});

test("nested groups, arrows and table headers follow local direction regardless of language", async () => {
  for (const dir of ["ltr", "rtl", "ltr"]) {
    const state = await page.locator("#direction").evaluate((root, dir) => {
      root.setAttribute("dir", dir);
      root.setAttribute("lang", dir === "rtl" ? "en" : "ar");
      const style = (selector: string) => getComputedStyle(root.querySelector(selector)!);
      return [
        style("button").borderTopLeftRadius,
        style("button:last-child").borderTopRightRadius,
        style("svg").scale,
        style("[data-slot=table-head]").textAlign,
      ];
    }, dir);
    assert.deepEqual(state, dir === "rtl" ? ["0px", "0px", "-1 1", "start"] : ["8px", "8px", "none", "left"]);
  }
});

test("checkbox hit areas stop at the adjacent cell with custom and stock padding", async () => {
  await page.setViewportSize({ width: 1100, height: 1100 });
  for (const dir of ["ltr", "rtl"]) {
    for (const rem of [16, 20, 32]) {
      const points = await page.evaluate(({ dir, rem }) => {
        document.documentElement.dir = dir;
        document.documentElement.style.fontSize = rem + "px";
        return Array.from(document.querySelectorAll<HTMLElement>("[role=checkbox]"), checkbox => {
          checkbox.onclick = () => checkbox.setAttribute("aria-checked", "true");
          checkbox.setAttribute("aria-checked", "false");
          const next = checkbox.parentElement!.nextElementSibling!.getBoundingClientRect();
          const box = checkbox.getBoundingClientRect();
          return {
            adjacent: dir === "ltr" ? next.left + 3 : next.right - 3,
            expanded: box.right + 4, y: box.top + box.height / 2,
          };
        });
      }, { dir, rem });
      const checked = () => page.locator('[aria-checked="true"]').count();
      for (const point of points) await page.mouse.click(point.adjacent, point.y);
      assert.equal(await checked(), 0, `Adjacent cell at ${rem}px in ${dir}`);
      for (const point of points) await page.mouse.click(point.expanded, point.y);
      assert.equal(await checked(), 8, `Expanded target at ${rem}px in ${dir}`);
      const stock = await page.locator("table").last().locator("td").first().boundingBox();
      assert.equal(stock?.width, rem * 2.75, `Stock selection column at ${rem}px in ${dir}`);
    }
  }
});

test("compact headers, sort buttons and cells yield to responsive classes", async () => {
  for (const width of [390, 900]) {
    await page.setViewportSize({ width, height: 900 });
    const sizes = await page.locator("table").last().evaluate(table => {
      const height = (selector: string) => table.querySelector(selector)!.getBoundingClientRect().height;
      const padding = getComputedStyle(table.querySelector("td:last-child")!);
      return [height("th:last-child"), height("button"), padding.paddingTop, padding.paddingBottom] as const;
    });
    const height = width < 768 ? 34 : 48;
    // Collapsed row borders can add a pixel.
    assert.ok(sizes[0] >= height && sizes[0] <= height + 1, JSON.stringify(sizes));
    assert.deepEqual(sizes.slice(1), width < 768 ? [34, "0px", "0px"] : [44, "12px", "12px"]);
  }
});

test("popup minimums yield to responsive utilities and fit narrow positioners", async () => {
  for (const [width, available, expected] of [
    [390, 112, [112, 112, 112, 112, 112, 112, 112, 112]],
    [390, 360, [160, 192, 138, 160, 138, 138, 160, 160]],
    [900, 800, [320, 224, 256, 208, 224, 256, 208, 256]],
  ] as const) {
    await page.setViewportSize({ width, height: 900 });
    const widths = await page.locator("section").evaluate((root, available) => {
      root.style.setProperty("--available-width", available + "px");
      return Array.from(root.querySelectorAll("[data-slot]"), child => child.getBoundingClientRect().width);
    }, available);
    assert.deepEqual(widths, expected);
  }
});

test("a variant of the root class cannot opt Nova controls into partial Fluent sizing", async () => {
  await page.setViewportSize({ width: 900, height: 900 });
  const button = page.locator("aside button");
  assert.equal(await button.evaluate(el => el.getBoundingClientRect().height), 32);
});

test("stock inline add-ons mirror within nested directions and yield to explicit insets", async () => {
  const group = page.locator("aside [data-slot=input-group]");
  for (const width of [390, 900]) {
    await page.setViewportSize({ width, height: 800 });
    for (const dir of ["rtl", "ltr"]) {
      const insets = await group.evaluate((el, dir) => {
        el.parentElement!.dir = dir === "rtl" ? "ltr" : "rtl";
        el.setAttribute("dir", dir);
        const addon = getComputedStyle(el.firstElementChild!);
        const input = getComputedStyle(el.lastElementChild!);
        return [addon.paddingInlineStart, input.paddingInlineStart, input.paddingInlineEnd];
      }, dir);
      assert.deepEqual(insets, [width < 768 ? "8px" : "16px", "6px", "10px"], dir);
    }
  }
});
