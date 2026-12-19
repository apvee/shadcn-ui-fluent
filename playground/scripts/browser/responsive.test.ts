import assert from "node:assert/strict";
import { test } from "node:test";
import { open, example } from "./fixtures.ts";

test("the header fits both skins across responsive breakpoints", async t => {
  const page = await open(t, "");
  const header = page.locator("header.sticky");
  await header.getByLabel("Fluent accent").click();
  await page.getByRole("option", { name: "Teams purple" }).click();
  for (const skin of ["Fluent Design", "Nova"]) {
    await header.getByRole("radio", { name: skin }).click();
    for (const width of [320, 368, 390, 400, 768, 896, 1024, 1366]) {
      await page.setViewportSize({ width, height: 850 });
      assert.ok(await header.evaluate(el => el.scrollWidth <= el.clientWidth && el.scrollHeight <= el.clientHeight), skin + " " + width);
      const actions = header.locator(".playground-header-actions");
      assert.ok(await actions.evaluate(el => el.clientHeight <= 40), skin + " wrapped at " + width);
      if (skin === "Fluent Design") {
        const value = header.locator("[data-slot=select-value]");
        assert.ok(await value.evaluate(el => el.scrollWidth <= el.clientWidth), "Accent clipped at " + width);
      }
      if (width >= 400) {
        const suffix = header.getByText("Design", { exact: true });
        assert.ok(await suffix.evaluate(el => el.getBoundingClientRect().width > 1), "Design hidden at " + width);
      }
    }
    await page.setViewportSize({ width: 1280, height: 900 });
    await page.evaluate(() => { document.documentElement.style.zoom = "200%"; });
    assert.ok(await header.evaluate(el => el.scrollWidth <= el.clientWidth), skin + " zoom");
    await page.evaluate(() => { document.documentElement.style.zoom = ""; });
  }
});

test("the shell leaves room for examples and all header controls as text grows", async t => {
  const page = await open(t, "?component=button");
  await page.locator("[data-example-title]").first().waitFor();
  for (const dir of ["ltr", "rtl"]) {
    await page.evaluate(dir => { document.documentElement.dir = dir; }, dir);
    for (const root of [16, 20, 32]) {
      await page.evaluate(root => { document.documentElement.style.fontSize = root + "px"; }, root);
      for (const width of [320, 390, 767, 768, 1024, 1440]) {
        await page.setViewportSize({ width, height: 844 });
        const layout = await page.evaluate(async () => {
          await document.fonts.ready;
          await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
          const header = document.querySelector("header.sticky")!;
          const main = document.querySelector("main.playground-content")!;
          const preview = main.querySelector("[data-slot=example-content]")!;
          const controls = Array.from(header.querySelectorAll("a, input[type=radio], button"));
          return {
            dir: getComputedStyle(header).direction,
            width: document.documentElement.scrollWidth,
            header: header.scrollWidth,
            main: main.clientWidth,
            preview: preview.clientWidth,
            content: main.querySelector(".playground-scroll")!.clientHeight,
            usable: controls.filter(control => {
              const { width, height, left, right } = control.getBoundingClientRect();
              return width >= 24 && height >= 24 && left >= 0 && right <= innerWidth;
            }).length,
            expected: controls.filter(control => control.getClientRects().length).length,
          };
        });
        const context = JSON.stringify({ viewport: width, root, ...layout });
        assert.equal(layout.dir, dir, context);
        assert.equal(layout.width, width, context);
        assert.equal(layout.header, width, context);
        assert.ok(layout.usable === layout.expected && layout.usable >= 7 && layout.content > 240, context);
        if (width <= 768) {
          assert.equal(layout.main, width, context);
          assert.ok(layout.preview >= Math.min(width - 120, 500), context);
        }
      }
    }
  }
});

test("keyboard users can reach either end of wide examples without moving the page sideways", async t => {
  const page = await open(t, "?component=button-group", { width: 320, height: 844 });
  await page.evaluate(() => { document.documentElement.style.fontSize = "32px"; });
  const pane = page.locator("#example-pagination [data-slot=example-content]");
  for (const dir of ["ltr", "rtl"]) {
    await page.evaluate(dir => { document.documentElement.dir = dir; }, dir);
    await page.waitForFunction(dir => getComputedStyle(document.querySelector("main")!).direction === dir, dir);
    const buttons = pane.getByRole("button");
    for (const target of [buttons.first(), buttons.last(), buttons.first()]) {
      await target.focus();
      assert.ok(await target.evaluate(el => {
        const bounds = el.getBoundingClientRect();
        const clip = el.closest("[data-slot=example-content]")!.getBoundingClientRect();
        return bounds.left >= clip.left - 1 && bounds.right <= clip.right + 1 &&
          el.contains(document.elementFromPoint(bounds.x + bounds.width / 2, bounds.y + bounds.height / 2));
      }), dir);
    }
    assert.equal(await page.locator(".playground-scroll").evaluate(el => el.scrollLeft), 0);
    await page.getByLabel("View source for Pagination", { exact: true }).press("Enter");
    await page.locator("pre[data-source-code]").waitFor();
    await page.getByLabel("Expand code").press("Enter");
    await page.getByRole("dialog").waitFor();
    await page.keyboard.press("Escape");
    await page.getByLabel("Close source").press("Enter");
  }
});

test("Calendar With Presets scrolls to both ends of a week at 200% text size", async t => {
  const page = await open(t, "?component=calendar", { width: 320, height: 844 });
  const body = page.locator("#example-with-presets [data-slot=card-content]");
  const days = body.locator("tbody tr").nth(1).locator("button[data-day]");
  await days.first().waitFor();
  await page.evaluate(() => { document.documentElement.style.fontSize = "32px"; });
  for (const skin of ["Fluent Design", "Nova"]) {
    await page.locator("header.sticky").getByRole("radio", { name: skin }).check();
    for (const dir of ["ltr", "rtl"]) {
      await page.evaluate(dir => { document.documentElement.dir = dir; }, dir);
      await page.waitForFunction(dir => getComputedStyle(document.querySelector("main")!).direction === dir, dir);
      const context = `${skin} ${dir}`;
      assert.equal(await days.count(), 7, context);
      assert.ok(await body.evaluate(el =>
        el.scrollWidth > el.clientWidth && getComputedStyle(el).overflowX === "auto"), context);
      for (const day of [days.first(), days.last(), days.first()]) {
        await day.focus();
        assert.ok(await day.evaluate(el => {
          const box = el.getBoundingClientRect();
          const clip = el.closest("[data-slot=card-content]")!.getBoundingClientRect();
          return document.activeElement === el && box.left >= clip.left - 1 && box.right <= clip.right + 1;
        }), context);
      }
    }
  }
});

test("Questionnaire Resume keeps all three actions separate at 200% text size", async t => {
  const page = await open(t, "?component=questionnaire", { width: 320, height: 844 });
  const actions = page.locator("#example-resume [data-slot=questionnaire-actions]");
  await actions.waitFor();
  await page.evaluate(() => { document.documentElement.style.fontSize = "32px"; });
  for (const skin of ["Fluent Design", "Nova"]) {
    await page.locator("header.sticky").getByRole("radio", { name: skin }).check();
    for (const dir of ["ltr", "rtl"]) {
      await page.evaluate(dir => { document.documentElement.dir = dir; }, dir);
      await page.waitForFunction(dir => getComputedStyle(document.querySelector("main")!).direction === dir, dir);
      const context = `${skin} ${dir}`;
      const buttons = actions.getByRole("button");
      assert.deepEqual(await buttons.allTextContents(), ["Reset changes", "Previous", "Next"], context);
      const overlap = await buttons.evaluateAll(nodes => {
        const boxes = nodes.map(node => node.getBoundingClientRect());
        return boxes.some((a, i) => boxes.slice(i + 1).some(b =>
          a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom));
      });
      assert.equal(overlap, false, context);
    }
  }
});

test("narrow previews leave room for avatar counts with compact spacing and large text", async t => {
  const page = await open(t, "?component=card", { width: 320, height: 844 });
  const count = page.locator("#example-meeting-notes [data-slot=avatar-group-count]");
  await count.waitFor();
  await page.addStyleTag({ content: `
    html { font-size: 32px; }
    .fluent, .fluent .fui-FluentProvider {
      --spacingHorizontalS: 6px;
      --spacingHorizontalM: 9px;
      --spacingHorizontalL: 12px;
    }
  ` });
  for (const dir of ["ltr", "rtl"]) {
    await page.evaluate(dir => { document.documentElement.dir = dir; }, dir);
    await page.waitForFunction(dir => getComputedStyle(document.querySelector("main")!).direction === dir, dir);
    assert.ok(await count.evaluate(el => {
      const bounds = el.getBoundingClientRect();
      const card = el.closest("[data-slot=card]")!.getBoundingClientRect();
      return bounds.left >= card.left && bounds.right <= card.right;
    }), dir);
  }
});

test("large text leaves room for the visible carousel slide between the outside arrows", async t => {
  const page = await open(t, "?component=carousel", { width: 320, height: 844 });
  await page.evaluate(() => { document.documentElement.style.fontSize = "32px"; });
  for (const id of ["plugin", "rtl"]) {
    const demo = page.locator("#example-" + id);
    const card = demo.locator("[data-slot=card]").first();
    assert.ok(await card.evaluate(el => {
      const label = el.querySelector("span")!.getBoundingClientRect();
      const bounds = el.getBoundingClientRect();
      return label.left >= bounds.left && label.right <= bounds.right;
    }), id);
    await demo.getByRole("button", { name: "Next slide" }).press("Enter");
    const previous = demo.getByRole("button", { name: "Previous slide" });
    assert.ok(await previous.isEnabled());
    await previous.press("Enter");
  }
});

test("Fluent grouped selects leave room to read the typed value", async t => {
  const page = await open(t, "?component=button-group");
  for (const width of [320, 390, 1440]) {
    await page.setViewportSize({ width, height: 844 });
    for (const id of ["with-select", "with-select-and-input"]) {
      const input = page.locator(`#example-${id} input[data-slot=input]`);
      await input.fill("123.45");
      const fits = await input.evaluate(el => {
        const css = getComputedStyle(el);
        const context = document.createElement("canvas").getContext("2d")!;
        context.font = css.font;
        const space = el.clientWidth - parseFloat(css.paddingLeft) - parseFloat(css.paddingRight);
        return space > context.measureText((el as HTMLInputElement).value).width;
      });
      assert.ok(fits, `${id} at ${width}px`);
    }
  }
});

test("Fluent groups preserve standalone Select sizing and normal button padding", async t => {
  const page = await open(t, "?component=button-group");
  const trigger = page.locator("#example-with-select [data-slot=select-trigger]");
  const minimum = await trigger.evaluate(el => {
    const group = el.parentElement!.cloneNode(true) as HTMLElement;
    group.querySelector("[data-slot=input]")!.remove();
    el.parentElement!.after(group);
    const min = getComputedStyle(group.querySelector("[data-slot=select-trigger]")!).minWidth;
    group.remove();
    return min;
  });
  assert.equal(minimum, "auto");
  const button = page.locator("#example-basic [data-slot=button]").first();
  assert.equal(await button.evaluate(el => getComputedStyle(el).paddingInlineStart), "10px");
});

test("Fluent horizontal button groups fit narrow rows without clipping labels", async t => {
  const page = await open(t, "");
  for (const component of ["button-group", "button"]) {
    await example(page, component, "[data-slot=button-group]");
    for (const width of [320, 390, 1440]) {
      await page.setViewportSize({ width, height: 844 });
      for (const dir of ["ltr", "rtl"]) {
        await page.locator("main.playground-content").evaluate((el, dir) => el.setAttribute("dir", dir), dir);
        const overflow = await page.locator("main [data-slot=example-content] [data-slot=button-group]:visible")
          .evaluateAll(groups => groups.flatMap(group => [group, ...group.querySelectorAll("button")]
            .filter(el => el.scrollWidth > el.clientWidth + 1)
            .map(el => el.closest("[data-example-title]")?.id)));
        if (component === "button-group") {
          const numbers = page.locator("#example-pagination [data-slot=button]");
          const widths = await numbers.evaluateAll(buttons => buttons.map(el => el.getBoundingClientRect().width));
          assert.ok(widths.length && Math.min(...widths) >= 24, `Pagination ${width}px ${dir}: ${widths}`);
          const rtl = page.locator("#example-rtl [data-slot=example-content]");
          assert.ok(await rtl.evaluate(el => el.scrollWidth <= el.clientWidth), "RTL example overflows");
        }
        assert.deepEqual(overflow, [], `${component} ${width}px ${dir}: ${overflow.join(", ")}`);
      }
    }
  }
});

test("horizontal pagination fields keep compact labels on one line and distribute free space", async t => {
  const page = await open(t, "?component=pagination", { width: 1573, height: 1489 });
  const compact = page.locator('label[for="select-rows-per-page"]');
  const full = page.locator('label[for$="-demo-pagination-size"]');
  await compact.waitFor();
  await full.waitFor();
  await page.evaluate(() => document.fonts.ready);
  assert.equal(await compact.evaluate(el => Math.round(el.clientHeight / parseFloat(getComputedStyle(el).lineHeight))), 1);
  assert.equal(await page.locator("#select-rows-per-page").evaluate(el => el.getBoundingClientRect().width), 80);
  assert.equal(await full.evaluate(el => getComputedStyle(el).flexBasis), "auto");
});

test("Carousel previews fit their panes and keep Previous reachable after Next", async t => {
  const page = await open(t, "?component=carousel");
  for (const skin of ["Fluent Design", "Nova"]) {
    await page.locator("header.sticky").getByRole("radio", { name: skin }).check();
    for (const width of [390, 768, 320]) {
      await page.setViewportSize({ width, height: 844 });
      for (const id of ["plugin", "rtl"]) {
        const demo = page.locator("#example-" + id);
        const next = demo.getByRole("button", { name: "Next slide" });
        const previous = demo.getByRole("button", { name: "Previous slide" });
        await next.hover();
        await next.press("Enter");
        assert.ok(await previous.isEnabled());
        assert.ok(await previous.evaluate(el => {
          const box = el.getBoundingClientRect();
          return el.contains(document.elementFromPoint(box.x + box.width / 2, box.y + box.height / 2));
        }), `${skin} ${id} Previous at ${width}px`);
        await previous.press("Enter");
        assert.ok(await previous.isDisabled());
      }
      const clipped = await page.locator("[data-slot=carousel]").evaluateAll(carousels => carousels.flatMap(el => {
        const pane = el.closest("[data-slot=example-content]")!;
        const { left, right } = pane.getBoundingClientRect();
        const outside = Array.from(el.querySelectorAll("button")).some(button => {
          const box = button.getBoundingClientRect();
          return box.width && (box.left < left - 1 || box.right > right + 1);
        });
        return outside || pane.scrollWidth > pane.clientWidth + 1 ? [pane.parentElement!.id] : [];
      }));
      assert.deepEqual(clipped, [], `${skin} ${width}px`);
    }
  }
});

test("Fluent keeps structural carousel and pagination arrows at Nova size", async t => {
  const page = await open(t, "");
  for (const [component, selector] of [
    ["carousel", "[data-slot=carousel-next] > svg"],
    ["pagination", "[data-slot=pagination-link] > svg[data-icon]"],
  ]) {
    const arrow = await example(page, component, selector);
    assert.deepEqual(await arrow.evaluate(el => [el.clientWidth, el.clientHeight]), [16, 16], component);
  }
});

test("Gallery keeps Codespaces in place when switching to Local and back", async t => {
  const page = await open(t, "?view=gallery", { width: 1438, height: 1489 });
  const card = page.locator("#example-codespaces-card");
  const tab = (name: string) => card.getByRole("tab", { name, exact: true });
  await tab("Local").waitFor();
  await page.evaluate(() => document.fonts.ready);
  const position = () => card.evaluate((el: HTMLElement) => [el.offsetLeft, el.offsetTop]);
  const start = await position();
  await tab("Local").click();
  await card.getByLabel("HTTPS URL").waitFor();
  assert.deepEqual(await position(), start);
  await tab("GitHub CLI").click();
  await card.getByLabel("CLI Command").waitFor();
  await tab("Codespaces").click();
  await card.getByText("Your workspaces in the cloud").waitFor();
  assert.deepEqual(await position(), start);

  await page.setViewportSize({ width: 390, height: 844 });
  const gallery = page.locator(".playground-gallery");
  assert.ok(await gallery.evaluate(el => el.scrollWidth <= el.clientWidth));
});

test("Fluent keeps Codespaces actions compact in the Gallery", async t => {
  const page = await open(t, "?view=gallery");
  const card = page.locator('[data-slot=card]').filter({ hasText: "Your workspaces in the cloud" }).first();
  await card.locator('[data-slot=dropdown-menu-trigger]').first().click();
  const items = page.getByRole("menuitem").locator(":scope > svg");
  await items.first().waitFor();
  assert.deepEqual(await items.evaluateAll(icons => icons.map(el => el.clientWidth)), Array(6).fill(16));
});
