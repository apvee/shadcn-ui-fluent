import assert from "node:assert/strict";
import { after, before, beforeEach, test } from "node:test";
import { cn } from "cn";
import type { Browser, Page } from "playwright";
import { layoutFixture, withProvider } from "./layout-fixture.ts";

// Keep Nova's layout classes, including variants that survive cn() merging.
const head = "h-10 px-2 text-left align-middle font-medium whitespace-nowrap [&:has([role=checkbox])]:pr-0";
const cell = "p-2 align-middle whitespace-nowrap [&:has([role=checkbox])]:pr-0";
function table(padding: string, size?: string) {
  const classes = cn("peer relative flex size-4 shrink-0 items-center justify-center border after:absolute after:-inset-x-3 after:-inset-y-2", padding && "mx-auto", size);
  const column = padding && "w-11 overflow-hidden";
  const checkbox = `<span role="checkbox" data-slot="checkbox" aria-checked="false" tabindex="0" class="${classes}"></span>`;
  return `<table data-slot="table" class="w-full">
    <thead data-slot="table-header"><tr data-slot="table-row">
      <th data-slot="table-head" class="${cn(head, column, padding)}">${checkbox}</th>
      <th data-slot="table-head" aria-sort="none" class="${cn(head, "md:h-12")}">
        <button data-slot="button" class="group/button inline-flex h-8 md:h-10">Name</button>
      </th>
    </tr></thead>
    <tbody data-slot="table-body"><tr data-slot="table-row">
      <td data-slot="table-cell" class="${cn(cell, column, padding)}">${checkbox}</td>
      <td data-slot="table-cell" class="${cn(cell, "md:py-3")}">Order</td>
    </tr></tbody>
  </table>`;
}

const tables = [
  table("p-4"), table("ps-3"), table("p-0", "size-6"), table(""),
].join("");
// Keep Nova's minimum width until the popup would exceed its positioner.
const menus = [
  ["context-menu-content", "min-w-[min(var(--available-width),9rem)]", "w-40 md:min-w-80"],
  ["menubar-content", "min-w-[min(var(--available-width),9rem)]", "w-48 md:min-w-56"],
  ["dropdown-menu-content", "w-(--anchor-width) min-w-[min(var(--available-width),8rem)]", "md:min-w-64"],
  ["context-menu-sub-content", "min-w-[min(var(--available-width),9rem)]", "w-40 md:min-w-52"],
  ["menubar-sub-content", "w-auto min-w-[min(var(--available-width),8rem)]", "md:min-w-56"],
  ["dropdown-menu-sub-content", "w-auto min-w-[min(var(--available-width),96px)]", "md:min-w-64"],
  ["select-content", "w-(--anchor-width) min-w-[min(var(--available-width),9rem)]", "md:min-w-52"],
  ["combobox-content", "w-(--anchor-width) min-w-[min(var(--available-width),calc(var(--anchor-width)+--spacing(7)))]", "md:min-w-64"],
].map(([slot, mobile, desktop]) =>
  `<div style="width:fit-content"><div data-slot="${slot}" class="${cn("p-1 overflow-x-hidden max-w-(--available-width)", mobile, desktop)}">Edit</div></div>`).join("");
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
    <button data-slot="button" class="rounded-s-lg">One</button>
    <button data-slot="button" class="rounded-e-lg!">Two</button>
  </div>
  <div data-slot="breadcrumb-list">
    <span data-slot="breadcrumb-separator" class="[&>svg]:size-3.5 [&>svg:dir(rtl)]:-scale-x-100"><svg></svg></span>
  </div>
  <div data-slot="table-head" class="text-left">Name</div>
`;
const html = `${tables}<section style="--anchor-width:96px">${menus}</section>
  <div dir="rtl" lang="en"><div id="direction" dir="ltr" lang="ar"><div class="fluent">${directionProbe}</div></div></div>`;

const manual = `<div dir="rtl"><div id="manual" class="fluent" dir="ltr">${directionProbe}</div></div>`;

function paginationArrows(iconOnly: boolean, padding = "") {
  const size = iconOnly ? "size-8" : "h-8 gap-1.5 px-2.5 has-data-[icon=inline-end]:pr-2 has-data-[icon=inline-start]:pl-2";
  return ["Previous", "Next"].map((text, index) => {
    const classes = cn("group/button inline-flex items-center justify-center border aria-expanded:bg-muted [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4", size,
      cn(index ? "pr-1.5!" : "pl-1.5!", padding), "aria-disabled:text-(--colorNeutralForegroundDisabled)");
    const arrow = `<svg class="rtl:-scale-x-100" data-icon="${index ? "inline-end" : "inline-start"}"></svg>`;
    const label = `<span class="hidden sm:block">${iconOnly ? "" : text}</span>`;
    return `<a data-slot="pagination-link" class="${classes}" aria-disabled="${!index}">${index ? label + arrow : arrow + label}</a>`;
  }).join("");
}
const pagination = `<nav class="fluent">
  ${paginationArrows(true)}${paginationArrows(false)}
  ${paginationArrows(true, "px-1! sm:px-2!")}${paginationArrows(false, "pl-4 pr-4")}
  <span style="color:var(--colorNeutralForegroundDisabled)"></span>
</nav><nav>${paginationArrows(true)}${paginationArrows(false)}</nav>`;

const boundaries = ["", "data-token-boundary", 'class="fui-FluentProvider"'];
const primaryButtons = `<main class="fluent" style="--colorBrandBackground:#123456">
  ${boundaries.map(boundary => `
    <div ${boundary} style="--colorBrandBackground:#345678;--colorBrandBackgroundHover:#456789;--colorBrandBackgroundPressed:#56789a">
      <button data-slot="button" class="group/button inline-flex transition-all bg-primary text-primary-foreground hover:bg-primary/80">Save</button>
    </div>`).join("")}
</main>`;

// Keep these isolated from the Playground and exercise Nova's actual cursor utilities.
const controls = `
  <div class="fluent">
    <section id="actions">
      <button data-slot="dialog-close">Close</button><a href="#target">Link</a>
      <select><option>Item</option></select><input type="file">
      <input type="checkbox" id="agree"><label for="agree">Agree</label>
      <label><input type="radio">Plan</label>
      <button data-readonly="false" contenteditable="false">Edit</button>
      <div data-slot="slider"><span data-slot="slider-thumb"></span></div>
      <div class="cursor-text" role="button">More</div>
      ${["button", "checkbox", "switch", "radio", "tab", "link", "combobox"].map(role =>
        `<span role="${role}"></span>`).join("")}
      ${["menuitem", "menuitemcheckbox", "menuitemradio", "option"].map(role =>
        `<div role="${role}" data-disabled="false" class="cursor-default"></div>`).join("")}
    </section>
    <div data-slot="field">
      <div data-slot="field-content"><label for="date">Date</label></div>
      <button id="date" data-slot="popover-trigger">Choose</button>
    </div>
    <section id="other">
      <button class="cursor-wait">Busy</button><button class="cursor-ew-resize">Resize</button>
      <button draggable="true" class="cursor-grab">Move</button>
      <button class="cursor-default">Cancel</button>
      <label class="cursor-wait"><input type="checkbox">Saving</label>
      <input role="combobox"><textarea></textarea><div data-slot="context-menu-trigger"></div>
    </section>
    <section id="inactive">
      <button disabled>Disabled</button><button aria-disabled="true">Unavailable</button>
      <fieldset disabled><button>Disabled child</button></fieldset>
      <div inert><button>Inert</button></div>
      <div aria-disabled="true"><button>Unavailable child</button></div>
      <button inert>Inert action</button>
      <div inert><div class="fluent"><div role="menuitem" class="cursor-default">Move</div></div></div>
      <div aria-disabled="true"><span role="button" class="cursor-text">More</span></div>
      <div role="button" class="cursor-text" data-readonly>Read only</div>
      <button draggable="true">Drag</button><span role="button" contenteditable>Edit</span>
      <a href="#disabled" aria-disabled="true">Unavailable</a>
      <label><input type="checkbox" aria-disabled="true">Unavailable choice</label>
      <label><span role="switch" data-readonly></span><input type="checkbox" hidden>Read only</label>
      <span role="switch" aria-readonly="true"></span><input type="checkbox" id="locked" hidden>
      <label for="locked">Locked</label>
      <div data-slot="field">
        <label for="fixed">Fixed</label><button id="fixed" data-slot="select-trigger" aria-readonly="true"></button>
      </div>
      <div role="option" data-disabled="true" class="cursor-default"></div>
      <label><input type="radio" disabled>Disabled choice</label>
      <span data-slot="select-scroll-up-button" class="cursor-default"></span>
      <div data-slot="card" tabindex="0"></div>
    </section>
  </div>
  <aside><button>Nova</button><input role="combobox"><textarea></textarea></aside>`;

const states = `<main class="fluent" style="
    --colorNeutralForeground4:#111; --colorNeutralForegroundDisabled:#222;
    --colorNeutralForeground1Selected:#333; --colorNeutralForeground2Selected:#444;
    --colorNeutralBackground1Selected:#555; --colorNeutralBackground2Selected:#666">
    <button data-slot="select-trigger" class="data-placeholder:text-muted-foreground" data-placeholder>Choose</button>
    <div data-slot="card" class="has-checked:bg-(--colorNeutralBackground1Selected) has-checked:text-(--colorNeutralForeground1Selected)"><input type="checkbox" checked>Default</div>
    <div data-slot="card" class="has-checked:bg-(--colorNeutralBackground2Selected) has-checked:text-(--colorNeutralForeground2Selected)"><input type="checkbox" checked>Alternative</div>
  </main>`;

const fields = `
  <div data-slot="field" data-orientation="vertical" class="flex flex-col gap-2 md:gap-6">
    <label data-slot="label" class="flex text-sm leading-none font-medium md:font-bold md:leading-8">Name</label>
    <input data-slot="input" class="px-2.5 md:px-6">
    <p data-slot="field-description" class="text-sm leading-normal nth-last-2:-mt-1 md:text-lg md:leading-8">Hint</p>
    <div data-slot="field-error" class="text-sm">Error</div>
  </div>
  <div data-slot="field" data-orientation="horizontal" class="flex gap-2">
    <label data-slot="field-label" class="text-sm leading-snug font-medium">Choice</label>
    <div data-slot="field-content" class="flex flex-col gap-0.5">
      <p data-slot="field-description" class="text-sm leading-normal">Details</p>
    </div>
  </div>
  <div data-slot="questionnaire-error" class="mt-2 text-sm">Required</div>`;

const partial = `
  <div data-slot="field" class="${cn("flex gap-2", "gap-y-1 md:gap-2")}"></div>
  <div data-slot="alert-dialog-content" class="${cn("grid p-4", "py-0 md:p-4")}">
    <div data-slot="alert-dialog-footer" class="${cn("flex p-4", "px-1 md:p-4")}"></div>
  </div>
  <div data-slot="alert" class="${cn("grid gap-0.5", "gap-x-4")}">
    <div data-slot="alert-action" class="absolute">Action</div>
  </div>
  <div data-slot="input-group" class="has-[>[data-align=inline-start]]:[&>input]:pl-1.5">
    <span data-align="inline-start">@</span><input class="${cn("px-2.5", "pr-8 md:px-2.5")}">
  </div>
  <div data-slot="input-group" class="has-[>[data-align=inline-end]]:[&>input]:pr-1.5">
    <input class="${cn("px-2.5", "pl-8 md:px-2.5")}"><span data-align="inline-end">kg</span>
  </div>`;

let css: string;
let browser: Browser;
let page: Page;
before(async () => {
  const setup = await layoutFixture(html + outside + controls + pagination + fields + partial + primaryButtons + states);
  css = setup.css;
  browser = setup.browser;
  page = await browser.newPage();
  await page.setContent(`<!doctype html><style>${setup.css}</style>${withProvider(`<main class="fluent">${html}</main>${outside}${manual}${pagination}`)}`);
  await page.locator("[data-scope]").evaluate(root => root.classList.add("fluent"));
});
after(async () => { await browser?.close(); });
beforeEach(async () => {
  await page.evaluate(() => {
    document.documentElement.removeAttribute("dir");
    document.documentElement.style.removeProperty("font-size");
  });
});

test("primary buttons inherit their resting color from the nearest boundary and read local hover and pressed colors", async t => {
  const panel = await browser.newPage();
  t.after(() => panel.close());
  await panel.setContent(`<!doctype html><style>${css}</style>${withProvider(primaryButtons)}`);
  for (const [index, boundary] of boundaries.entries()) {
    const context = boundary || "unmarked child";
    const button = panel.locator("button").nth(index);
    const background = () => button.evaluate(el => {
      el.getAnimations().forEach(animation => animation.finish());
      return getComputedStyle(el).backgroundColor;
    });
    await panel.mouse.move(600, 400);
    assert.equal(await background(), boundary ? "rgb(52, 86, 120)" : "rgb(18, 52, 86)", context);
    await button.hover();
    assert.equal(await background(), "rgb(69, 103, 137)", context);
    await panel.mouse.down();
    assert.equal(await background(), "rgb(86, 120, 154)", context);
    await panel.mouse.up();
  }
});

test("disabled Select text takes precedence over its placeholder and consumer-selected Cards retain their colors on hover", async t => {
  const panel = await browser.newPage();
  t.after(() => panel.close());
  await panel.setContent(`<!doctype html><style>${css}</style>${withProvider(states)}`);
  const trigger = panel.locator("button");
  assert.equal(await trigger.evaluate(el => getComputedStyle(el).color), "rgb(17, 17, 17)");
  await trigger.evaluate(el => el.setAttribute("disabled", ""));
  assert.equal(await trigger.evaluate(el => getComputedStyle(el).color), "rgb(34, 34, 34)");
  const expected = [
    ["rgb(51, 51, 51)", "rgb(85, 85, 85)"],
    ["rgb(68, 68, 68)", "rgb(102, 102, 102)"],
  ];
  for (const [index, colors] of expected.entries()) {
    const card = panel.locator("[data-slot=card]").nth(index);
    await card.hover();
    assert.deepEqual(await card.evaluate(el => [getComputedStyle(el).color, getComputedStyle(el).backgroundColor]), colors);
  }
});

test("overriding one axis or one edge keeps the other defaults", async t => {
  const panel = await browser.newPage();
  t.after(() => panel.close());
  await panel.setContent(`<!doctype html><style>${css}</style>${withProvider(
    `<main class="fluent">${partial}</main><aside>${partial}</aside>`)}`);
  const metrics = (scope: string) => panel.locator(scope).evaluate(root => {
    const style = (selector: string) => getComputedStyle(root.querySelector(selector)!);
    const dialog = style("[data-slot=alert-dialog-content]");
    return [style("[data-slot=field]").rowGap, dialog.paddingTop, style("[data-slot=alert]").columnGap,
      style("span + input").paddingRight, style("input:first-child").paddingLeft, dialog.paddingLeft];
  });
  await panel.setViewportSize({ width: 390, height: 600 });
  const nova = await metrics("aside");
  assert.deepEqual(nova, ["4px", "0px", "16px", "32px", "32px", "16px"]);
  assert.deepEqual(await metrics("main"), [...nova.slice(0, -1), "24px"]);
  const footer = panel.locator("main [data-slot=alert-dialog-footer]");
  assert.equal(await footer.evaluate(el => getComputedStyle(el).padding), "0px 4px");
  await panel.setViewportSize({ width: 980, height: 600 });
  const restored = await metrics("aside");
  assert.deepEqual(restored, ["8px", "16px", "16px", "10px", "10px", "16px"]);
  assert.deepEqual(await metrics("main"), restored);
  assert.equal(await footer.evaluate(el => getComputedStyle(el).padding), "16px");
});

test("standalone field metrics retain horizontal gaps, responsive overrides and Nova siblings", async t => {
  const panel = await browser.newPage();
  t.after(() => panel.close());
  await panel.setContent(`<!doctype html><style>${css}</style>${withProvider(
    `<main class="fluent" dir="rtl">${fields}</main><aside>${fields}</aside>`)}`);
  const metrics = (scope: string) => panel.locator(scope).evaluate(root => {
    const style = (selector: string) => getComputedStyle(root.querySelector(selector)!);
    const hint = style("p");
    const error = style("[data-slot=field-error]");
    const choice = style("[data-orientation=horizontal]");
    const question = style("[data-slot=questionnaire-error]");
    return [
      style("[data-slot=field]").rowGap, style("label").lineHeight, style("label").fontWeight,
      style("input").paddingInlineStart, hint.fontSize, hint.lineHeight, hint.marginTop,
      error.fontSize, error.lineHeight, choice.columnGap, style("[data-slot=field-label]").paddingTop,
      style("[data-slot=field-content] p").fontSize, question.fontSize, question.marginTop,
    ];
  });
  await panel.setViewportSize({ width: 390, height: 800 });
  assert.deepEqual(await metrics("aside"), ["8px", "14px", "500", "10px", "14px", "21px", "-4px",
    "14px", "20px", "8px", "0px", "14px", "14px", "8px"]);
  assert.deepEqual(await metrics("main"), ["2px", "20px", "400", "10px", "12px", "16px", "0px",
    "12px", "16px", "8px", "0px", "12px", "14px", "8px"]);
  await panel.setViewportSize({ width: 1024, height: 800 });
  assert.deepEqual((await metrics("main")).slice(0, 6), ["24px", "32px", "700", "24px", "20px", "32px"]);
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
    assert.deepEqual(state, dir === "rtl" ? ["0px", "0px", "-1 1", "start"] : ["8px", "8px", "none", "start"]);
  }
});

test("pagination preserves Nova arrow offsets, desktop labels and custom padding", async () => {
  for (const width of [400, 1000]) {
    await page.setViewportSize({ width, height: 900 });
    for (const dir of ["ltr", "rtl"]) {
      const links = await page.locator("nav a").evaluateAll((anchors, dir) => {
        for (const nav of document.querySelectorAll("nav")) nav.dir = dir;
        return anchors.map(anchor => {
          const box = anchor.getBoundingClientRect();
          const icon = anchor.querySelector("svg")!;
          const arrow = icon.getBoundingClientRect();
          const style = getComputedStyle(anchor);
          return {
            offset: (arrow.left + arrow.right - box.left - box.right) / 2,
            size: arrow.width,
            scale: getComputedStyle(icon).scale,
            label: anchor.querySelector("span")!.getBoundingClientRect().width > 0,
            padding: [style.paddingLeft, style.paddingRight],
          };
        });
      }, dir);
      const context = `${width}px ${dir}`;
      const standalone = width < 640 ? 4 : 2;
      assert.deepEqual(links.slice(0, standalone).map(link => link.offset),
        links.slice(8, 8 + standalone).map(link => link.offset), context);
      assert.deepEqual(links.slice(4, 6).map(link => link.offset), [0, 0], context);
      assert.deepEqual(links.slice(0, 4).map(link => link.size), [16, 16, 16, 16], context);
      assert.deepEqual(links.slice(0, 4).map(link => link.scale), Array(4).fill(dir === "rtl" ? "-1 1" : "none"), context);
      assert.deepEqual(links.slice(2, 4).map(link => link.label), [width >= 640, width >= 640], context);
      const inset = width < 640 ? "4px" : "8px";
      assert.deepEqual(links.slice(4, 8).map(link => link.padding), [
        [inset, inset], [inset, inset], ["6px", "16px"], ["16px", "6px"],
      ], context);
      assert.deepEqual(links.slice(8).map(link => link.padding), [
        ["6px", "0px"], ["0px", "6px"], ["6px", "10px"], ["10px", "6px"],
      ], `Nova ${context}`);
    }
  }
});

test("pagination supports Fluent disabled ink without reducing opacity", async () => {
  const ink = await page.locator("nav.fluent > span").evaluate(el => getComputedStyle(el).color);
  const colors = await page.locator("nav.fluent a").evaluateAll(anchors => anchors.slice(0, 2).map(el => {
    const style = getComputedStyle(el);
    return [style.color, style.opacity];
  }));
  assert.deepEqual(colors[0], [ink, "1"]);
  assert.notEqual(colors[1][0], ink);
});

test("stock and customized selection columns contain enlarged checkbox targets at text zoom", async () => {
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
      const column = await page.locator("table").last().locator("td").first().boundingBox();
      assert.equal(column?.width, rem * 2.75, `Selection column at ${rem}px in ${dir}`);
    }
  }
});

test("Fluent table headers, sort buttons and cells yield to responsive classes", async () => {
  for (const width of [390, 900]) {
    await page.setViewportSize({ width, height: 900 });
    const sizes = await page.locator("table").last().evaluate(table => {
      const height = (selector: string) => table.querySelector(selector)!.getBoundingClientRect().height;
      const padding = getComputedStyle(table.querySelector("td:last-child")!);
      return [height("th:last-child"), height("button"), padding.paddingTop, padding.paddingBottom, height("td:last-child")] as const;
    });
    if (width < 768) {
      assert.deepEqual(sizes, [45, 44, "0px", "0px", 45]);
    } else {
      // Collapsed row borders can add a pixel to the explicit header height.
      assert.ok(sizes[0] >= 48 && sizes[0] <= 49, JSON.stringify(sizes));
      assert.deepEqual(sizes.slice(1), [40, "12px", "12px", 45]);
    }
  }
});

test("consumer popup constraints fit narrow positioners and yield to desktop utilities", async () => {
  for (const [width, available, expected] of [
    [390, 112, [112, 112, 112, 112, 112, 96, 112, 112]],
    [390, 360, [160, 192, 128, 160, 128, 96, 144, 124]],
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

test("Fluent gives enabled actions a pointer and respects inactive states and consumer cursor choices", async t => {
  const panel = await browser.newPage();
  t.after(() => panel.close());
  await panel.setContent(controls);
  await panel.addStyleTag({ content: css });
  const cursors = (selector: string) => panel.locator(selector).evaluateAll(nodes => nodes.map(el => getComputedStyle(el).cursor));
  const inactive = (scope: string) => panel.evaluate(scope => {
    const root = document.querySelector("body > div")!;
    root.className = scope;
    return Array.from(root.querySelectorAll("#inactive :not(a), #other :is(input[role], textarea, [data-slot=context-menu-trigger])"), el => getComputedStyle(el).cursor);
  }, scope);
  assert.ok((await cursors("#actions > :not(.cursor-text), #actions label input, #actions [data-slot=slider-thumb], #date")).every(cursor => cursor === "pointer"));
  assert.deepEqual(await cursors("#inactive a"), ["default"]);
  assert.deepEqual(await cursors(".cursor-text, #other label"), ["text", "wait", "text", "text"]);
  assert.deepEqual(await inactive("fluent"), await inactive(""));
  assert.deepEqual(await panel.locator("#other button").evaluateAll(buttons =>
    buttons.map(button => getComputedStyle(button).cursor)), ["wait", "ew-resize", "grab", "default"]);
});
