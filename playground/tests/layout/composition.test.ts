import assert from "node:assert/strict";
import { after, before, beforeEach, test } from "node:test";
import type { Browser, Page } from "playwright";
import { layoutFixture, withProvider } from "../fixtures/layout-fixture.ts";
import { outside, html, manual, pagination, boundaries, primaryButtons, controls, states, fields, partial } from "../fixtures/composition.ts";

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
