import assert from "node:assert/strict";
import { test } from "node:test";
import { cn } from "cn";
import { layoutFixture, withProvider } from "../layout-fixture.ts";
import { open, example, contrast, choosePalette } from "./fixtures.ts";

test("Fluent surface defaults yield to Tailwind gaps and leave chart text intact", async t => {
  const page = await open(t, "?component=chart");
  const card = page.locator("#example-area-chart [data-slot=card]");
  await card.waitFor();
  const gaps = () => card.evaluate(root => {
    const probe = document.createElement("div");
    root.append(probe);
    const measure = (slot: string, classes: string) => {
      probe.dataset.slot = slot;
      probe.className = classes;
      return getComputedStyle(probe).rowGap;
    };
    const result = [
      getComputedStyle(root.querySelector("[data-slot=card-header]")!).rowGap,
      getComputedStyle(root.querySelector("[data-slot=card-footer] .grid")!).rowGap,
      getComputedStyle(root.querySelector("[data-slot=card-footer] .leading-none")!).lineHeight,
      measure("card-footer", "flex"),
      measure("card-footer", "flex gap-2"),
      measure("empty-header", "flex gap-2"),
      measure("alert-dialog-header", "grid gap-1.5"),
      measure("sheet-content", "flex gap-4"),
      measure("sheet-content", "flex gap-6"),
      measure("card-header", "grid gap-1 gap-y-1"),
      measure("empty-header", "flex gap-2 gap-y-2 md:flex"),
      measure("card-header", "grid gap-1 lg:gap-6"),
      measure("empty-header", "flex gap-2 md:gap-2"),
      measure("sheet-content", "flex gap-4 md:gap-4"),
    ];
    probe.remove();
    return result;
  });
  const expected = ["4px", "8px", "14px", "normal", "8px", "8px", "6px", "16px", "24px", "4px", "8px"];
  assert.deepEqual(await gaps(), [...expected, "24px", "8px", "16px"]);
  await page.setViewportSize({ width: 390, height: 844 });
  assert.deepEqual(await gaps(), [...expected, "4px", "8px", "16px"]);
});

test("important display utilities preserve explicit vertical gaps on Fluent surfaces", async t => {
  // Compile consumer classes that do not occur in the Playground demos.
  const cases = [
    ["card-header", "grid", "gap-1"],
    ["alert-dialog-header", "grid", "gap-1.5"],
    ["sheet-content", "flex", "gap-4"],
    ["empty-header", "flex", "gap-2"],
  ].flatMap(([slot, display, gap]) => [
    `${display}! ${gap} gap-y-3`,
    `${display} ${gap} gap-y-3 md:${display}!`,
    `${display} ${gap} gap-y-3! md:${display}!`,
    `${display} ${gap} gap-y-3 md:!${display}`,
  ].map(classes => ({ slot, classes })));
  const html = withProvider('<main class="fluent">' +
    cases.map(({ slot, classes }) => `<div data-slot="${slot}" class="${classes}"></div>`).join("") + "</main>");
  const fixture = await layoutFixture(html);
  t.after(() => fixture.browser.close());
  const page = await fixture.browser.newPage();
  await page.setContent(`<style>${fixture.css}</style>` + html);
  for (const width of [390, 1280]) {
    await page.setViewportSize({ width, height: 800 });
    const gaps = await page.locator("[data-slot]").evaluateAll(nodes => nodes.map(el => getComputedStyle(el).rowGap));
    assert.deepEqual(gaps, cases.map(() => "12px"), `Explicit gap-y-3 at ${width}px`);
  }
});

test("Data Table exposes selection and action column names in both reading directions", async t => {
  const page = await open(t, "?component=data-table");
  await page.locator("#example-rtl table").waitFor();
  assert.deepEqual(await page.locator("#example-rtl tbody td").nth(2).evaluate(cell => {
    const { direction, textAlign } = getComputedStyle(cell);
    return [direction, textAlign];
  }), ["rtl", "start"]);
  const client = await page.context().newCDPSession(page);
  const { nodes } = await client.send("Accessibility.getFullAXTree");
  const headers = nodes.filter(node => node.role?.value === "columnheader").map(node => node.name?.value);
  assert.deepEqual(headers, [
    "Select all", "Status", "Email", "Amount", "Actions",
    "تحديد الكل", "الحالة", "البريد الإلكتروني", "المبلغ", "الإجراءات",
  ]);
});

test("Fluent table headers follow body densities and grow with content", async t => {
  const page = await open(t, "");
  const table = await example(page, "data-table", "table:has(th[aria-sort] > [data-slot=button])");
  for (const size of ["medium", "small", "extra-small"]) {
    const controls = page.getByRole("tablist", { name: "Table density" }).first();
    await controls.getByRole("tab", { name: new RegExp("^" + size.replace("-", " ") + "$", "i") }).click();
    const metrics = await table.evaluate(el => {
      const head = el.querySelector("thead tr")!;
      const sort = head.querySelector("th[aria-sort] > [data-slot=button]")!;
      const checkbox = head.querySelector<HTMLElement>("[data-slot=checkbox]")!;
      const withCheckbox = head.getBoundingClientRect().height;
      checkbox.style.display = "none";
      const plain = head.getBoundingClientRect().height;
      checkbox.style.removeProperty("display");
      return {
        withCheckbox, plain, button: sort.getBoundingClientRect().height,
        lineHeight: getComputedStyle(sort).lineHeight,
      };
    });
    // Collapsed row borders contribute up to one pixel.
    const expected = size === "medium" ? 32 : size === "small" ? 28 : 24;
    for (const height of [metrics.withCheckbox, metrics.plain]) assert.ok(height >= expected && height <= expected + 1, size);
    assert.equal(metrics.button, expected, size);
    assert.equal(metrics.lineHeight, size === "extra-small" ? "16px" : "20px", size);
  }
  const grown = await table.evaluate(el => {
    const sort = el.querySelector("th[aria-sort] > [data-slot=button]")!;
    sort.classList.replace("h-8", "h-auto");
    const content = document.createElement("span");
    content.style.height = "60px";
    sort.append(content);
    return [sort, sort.closest("tr")!].map(node => node.getBoundingClientRect().height);
  });
  assert.ok(grown.every(height => height >= 60));
});

test("Fluent Table headers align to start regardless of language and respect explicit alignment", async t => {
  const page = await open(t, "?component=table");
  const header = page.locator("th[data-slot=table-head].text-left").first();
  for (const dir of ["rtl", "ltr"]) {
    for (const lang of ["en", "ar"]) {
      const alignment = await header.evaluate((el, { dir, lang }) => {
        const row = el.parentElement!;
        row.dir = dir;
        row.lang = lang;
        const measure = (name: string) => {
          const probe = el.cloneNode(false) as HTMLElement;
          probe.classList.replace("text-left", name);
          row.append(probe);
          const value = getComputedStyle(probe).textAlign;
          probe.remove();
          return value;
        };
        return [getComputedStyle(el).direction, getComputedStyle(el).textAlign,
          measure("text-right"), measure("text-center"), measure("text-end")];
      }, { dir, lang });
      assert.deepEqual(alignment, [dir, "start", "right", "center", "end"], dir + " " + lang);
    }
  }
});

test("Fluent Table selection is local to each row and preserves Nova expansion", async t => {
  const page = await open(t, "?component=table");
  await page.addStyleTag({ content: "* { transition: none !important }" });
  const rows = await page.locator("tbody tr[data-slot=table-row]").first().evaluate(row => {
    const cell = row.querySelector("td")!;
    const child = row.cloneNode(false) as HTMLElement;
    child.innerHTML = '<td><div><span><button aria-expanded="false">Details</button></span></div></td>';
    const nested = document.createElement("table");
    nested.createTBody().append(child);
    cell.append(nested);
    const fill = () => [getComputedStyle(row).backgroundColor, getComputedStyle(child).backgroundColor];
    const initial = fill();
    child.dataset.state = "selected";
    const selected = fill();
    row.dataset.state = "selected";
    const both = fill();
    delete child.dataset.state;
    const parent = fill();
    delete row.dataset.state;
    child.querySelector("button")!.setAttribute("aria-expanded", "true");
    return { initial, selected, both, parent, expanded: fill() };
  });
  assert.notEqual(rows.selected[1], rows.initial[1]);
  assert.equal(rows.selected[0], rows.initial[0]);
  assert.deepEqual(rows.both, [rows.selected[1], rows.selected[1]]);
  assert.deepEqual(rows.parent, [rows.selected[1], rows.initial[1]]);
  // Nova's has-aria-expanded utility also matches the enclosing row.
  assert.notEqual(rows.expanded[1], rows.initial[1]);
  assert.equal(rows.expanded[0], rows.expanded[1]);
});

test("Table body density and card styling stay local in both directions", async t => {
  const page = await open(t, "?component=data-table");
  await page.addStyleTag({ content: "* { transition: none !important }" });
  await page.locator("header.sticky").getByRole("radio", { name: "Dark" }).check();
  for (const [id, direction, success] of [["demo", "ltr", "success"], ["rtl", "rtl", "ناجح"]]) {
    const block = page.locator("#example-" + id);
    const table = block.locator("table").first();
    const label = table.getByText(success, { exact: true }).first();
    assert.equal(await label.textContent(), success);
    assert.equal(await label.evaluate(el => getComputedStyle(el).direction), direction);
    await block.getByRole("button", { name: id === "demo" ? "Next" : "التالي", exact: true }).click();
    const failed = table.getByText(id === "demo" ? "failed" : "فشل", { exact: true });
    assert.equal(await failed.count(), 1);
    assert.ok(await failed.evaluate(contrast, false) >= 4.5);
    await block.getByRole("button", { name: id === "demo" ? "Previous" : "السابق", exact: true }).click();
    const row = table.locator("tbody tr").first();
    await row.hover();
    assert.ok(await label.evaluate(contrast, false) >= 4.5);
    await row.getByRole("checkbox").click();
    assert.ok(await label.evaluate(contrast, false) >= 4.5);
    await table.evaluate(el => {
      const nested = document.createElement("div");
      nested.dataset.slot = "table-container";
      nested.innerHTML = '<table data-slot="table"><tbody><tr><td data-slot="table-cell">Nested</td></tr></tbody></table>';
      el.querySelector("tbody tr:last-child td:last-child")!.append(nested);
    });
    for (const card of [true, false]) {
      await block.getByRole("switch", { name: "Card" }).click();
      for (const [name, radius, minimum, head] of [["Small", 8, 35, 28], ["Extra small", 4, 24, 24], ["Medium", 12, 45, 32]] as const) {
        await block.getByRole("tab", { name, exact: true }).click();
        const metrics = await table.evaluate(el => {
          const container = getComputedStyle(el.parentElement!);
          const nested = el.querySelector("table")!;
          const cell = getComputedStyle(el.querySelector("tbody tr:first-child > td")!);
          return {
            radius: container.borderRadius, hasFill: container.backgroundColor !== "rgba(0, 0, 0, 0)",
            header: el.querySelector("thead tr")!.getBoundingClientRect().height,
            padding: cell.paddingBlock, height: parseFloat(cell.height),
            nestedHeight: getComputedStyle(nested.querySelector("td")!).height,
            nestedRadius: getComputedStyle(nested.parentElement!).borderRadius,
          };
        });
        const { header, height, ...appearance } = metrics;
        assert.ok(header >= head && header <= head + 1, id + " " + name + " header " + header);
        assert.ok(height >= minimum && height <= minimum + 1, id + " " + name + " " + height);
        assert.deepEqual(appearance, {
          radius: card ? radius + "px" : "0px", hasFill: card, padding: "0px",
          nestedHeight: "45px", nestedRadius: "0px",
        }, id + " " + name);
      }
    }
    assert.doesNotMatch(await table.getAttribute("class") ?? "", /fluent-table/);
  }
});

test("Outline Card links and native selection labels give visible feedback", async t => {
  const page = await open(t, "?component=card");
  const cards = page.locator('[data-slot="card"].fluent-card-outline');
  const link = page.getByRole("link", { name: "Go to the Outline example" }).locator('[data-slot="card"]');
  const selectable = cards.filter({ has: page.locator("input:enabled") });
  const disabled = cards.filter({ has: page.locator("input:disabled") });
  const stroke = (card: typeof cards) => card.evaluate(el => getComputedStyle(el, "::after").borderColor);
  const rest = await stroke(link);
  await link.hover();
  const hover = await stroke(link);
  assert.notEqual(hover, rest);
  await page.mouse.down();
  assert.notEqual(await stroke(link), hover);
  await page.mouse.move(0, 0);
  await page.mouse.up();
  await selectable.click();
  assert.equal(await selectable.getByRole("checkbox").isChecked(), true);
  const selected = await stroke(selectable);
  assert.notEqual(selected, rest);
  assert.notEqual(selected, hover);
  const inactive = await stroke(disabled);
  await disabled.hover();
  assert.equal(await stroke(disabled), inactive);
  assert.equal(await stroke(selectable), selected);
});

test("nested Alert intents retain their own colors and readable text", async t => {
  const page = await open(t, "?component=alert");
  const block = page.locator("#fluent-intents");
  const alerts = block.locator("[data-slot=alert]");
  await alerts.first().waitFor();
  assert.equal(await block.getByRole("status").count(), 1);
  assert.equal(await block.getByRole("alert").count(), 3);
  for (const dark of [false, true]) {
    await choosePalette(page, "web", dark);
    const colors = await alerts.evaluateAll(nodes => {
      const read = (node: Element) => [
        getComputedStyle(node).backgroundColor, getComputedStyle(node).borderColor,
        getComputedStyle(node.querySelector("svg")!).color,
        getComputedStyle(node.querySelector("[data-slot=alert-description]")!).color,
      ];
      const warning = nodes[2];
      return nodes.map(node => {
        const original = read(node);
        const probe = warning.appendChild(node.cloneNode(true) as HTMLElement);
        probe.dataset.intent = "error";
        const nested = read(probe);
        probe.remove();
        return { original, nested };
      });
    });
    for (const { original, nested } of colors) assert.deepEqual(nested, original);
    assert.equal(new Set(colors.map(pair => pair.original[0])).size, 4);
    for (const description of await block.locator("[data-slot=alert-description]").all()) {
      assert.ok(await description.evaluate(contrast, false) >= 4.5);
    }
  }
});

test("clicking Status beside a padded selection cell leaves the payment unselected", async t => {
  const page = await open(t, "?component=data-table");
  const cells = page.locator("#example-demo tbody tr td:first-child");
  const row = page.locator("#example-demo tbody tr").first();
  const checkbox = row.getByRole("checkbox");
  await checkbox.scrollIntoViewIfNeeded();
  const padded = cn(await cells.first().getAttribute("class"), "p-4");
  await cells.evaluateAll((nodes, classes) => nodes.forEach(cell => cell.setAttribute("class", classes)), padded);
  const status = row.getByRole("cell").nth(1);
  const bounds = await status.boundingBox();
  assert.ok(bounds);
  await page.mouse.click(bounds.x + 3, bounds.y + bounds.height / 2);
  assert.equal(await checkbox.isChecked(), false);
  await checkbox.click();
  assert.equal(await checkbox.isChecked(), true);
});

test("translated actions leave the actual Alert message readable at mobile widths", async t => {
  const page = await open(t, "?component=alert");
  const alert = page.locator("#example-with-actions [data-slot=alert]").first();
  await alert.waitFor();
  await page.evaluate(() => document.fonts.ready);
  for (const width of [260, 320, 390]) {
    const collisions = await alert.evaluate((element, width) => {
      const button = element.querySelector("button")!;
      const range = document.createRange();
      range.selectNodeContents(element.querySelector("[data-slot=alert-title]")!);
      element.style.width = width + "px";
      return ["Annulla invio", "Rückgängig", "Undo changes"].filter(label => {
        button.textContent = label;
        const b = button.getBoundingClientRect();
        return Array.from(range.getClientRects()).some(r =>
          r.left < b.right && r.right > b.left && r.top < b.bottom && r.bottom > b.top);
      });
    }, width);
    assert.deepEqual(collisions, [], `Message intersects action at ${width}px`);
  }
});

test("active sidebar indicators sit beyond the logical leading edge", async t => {
  const page = await open(t, "?component=button");
  const link = page.locator('[data-slot=sidebar-menu-button][aria-current=page]').first();
  for (const dir of ["ltr", "rtl"]) {
    assert.deepEqual(await link.evaluate((node, dir) => {
      node.setAttribute("dir", dir);
      const mark = getComputedStyle(node, "::before");
      return [mark.insetInlineStart, mark.width, getComputedStyle(node).overflow];
    }, dir), ["-6px", "4px", "visible"]);
  }
});
