import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import type { Browser, Page } from "playwright";
import { layoutFixture, withProvider } from "../fixtures/layout-fixture.ts";

const variants = [
  ["", "NeutralBackground1"],
  ["fluent-card-filled-alternative", "NeutralBackground2"],
  ["fluent-card-outline", "TransparentBackground"],
  ["fluent-card-subtle", "SubtleBackground"],
];
const html = `<main class="fluent">
  ${["info", "success", "warning", "error"].map(intent => `
    <div data-slot="alert" class="fluent-intent-${intent} bg-card border text-destructive *:[svg]:text-current *:[svg]:translate-y-0.5 *:[svg:not([class*='size-'])]:size-4">
      <svg></svg><div data-slot="alert-description" class="text-muted-foreground">Message</div>
    </div>`).join("")}
  ${variants.map(([appearance]) => {
    const card = `<div data-slot="card" class="${appearance} relative rounded-xl bg-card text-card-foreground ring-1 ring-foreground/10">`;
    return `<a href="#report">${card}Open</div></a>
      ${card}<label><input type="checkbox" data-card-selection>Select</label></div>
      ${card}<input type="checkbox" data-card-selection disabled>Disabled</div>`;
  }).join("")}
  ${["", "fluent-table-small", "fluent-table-extra-small"].map(size => `
    <div data-slot="table-container" class="overflow-x-auto">
      <table data-slot="table" class="text-sm fluent-table-card ${size}">
        <thead data-slot="table-header" class="[&_tr]:border-b"><tr data-slot="table-row" class="border-b">
          <th data-slot="table-head" class="h-10 font-medium" aria-sort="none"><button data-slot="button" class="group/button inline-flex h-8">Title</button></th></tr></thead>
        <tbody data-slot="table-body" class="[&_tr:last-child]:border-0"><tr data-slot="table-row" class="border-b">
          <td data-slot="table-cell" class="p-2">Report</td></tr></tbody>
      </table>
    </div>`).join("")}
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

test("Alert intent sets the Fluent message bar surface and icon, including destructive overrides", async () => {
  const colors = await page.locator("[data-slot=alert]").evaluateAll(alerts => alerts.map(alert => {
    const style = getComputedStyle(alert);
    const icon = getComputedStyle(alert.firstElementChild!);
    return [style.backgroundColor, style.borderTopColor, icon.color, icon.width, icon.translate,
      getComputedStyle(alert.lastElementChild!).color];
  }));
  const expected = await page.locator("main").evaluate(root => {
    const sample = root.appendChild(document.createElement("span"));
    const color = (token: string) => {
      sample.style.color = `var(--color${token})`;
      return getComputedStyle(sample).color;
    };
    return ["", "StatusSuccess", "StatusWarning", "StatusDanger"].map(status => [
      color(status ? status + "Background1" : "NeutralBackground3"),
      color(status ? status + "Border1" : "NeutralStroke1"),
      color(status ? status + (status === "StatusWarning" ? "Foreground3" : "Foreground1") : "NeutralForeground3"),
      "20px", "none", color("NeutralForeground1"),
    ]);
  });
  assert.deepEqual(colors, expected);
});

test("Card links and enabled selections respond to hover and press, checked and disabled keep their own surface", async () => {
  for (const [index, [appearance, token]] of variants.entries()) {
    const cards = page.locator("[data-slot=card]");
    for (const offset of [0, 1, 2]) {
      const card = cards.nth(index * 3 + offset);
      const matches = (value: string) => card.evaluate((card, value) => {
        const sample = card.appendChild(document.createElement("span"));
        sample.style.backgroundColor = `var(--color${value})`;
        const same = getComputedStyle(card).backgroundColor === getComputedStyle(sample).backgroundColor;
        sample.remove();
        return same;
      }, value);
      const stroke = () => card.evaluate(el => getComputedStyle(el, "::after").borderTopColor);
      const rest = await stroke();
      await card.hover();
      if (offset === 2) {
        assert.ok(await matches(index === 2 ? token : "NeutralBackgroundDisabled"), appearance);
        continue;
      }
      assert.ok(await matches(token + "Hover"), appearance + " hover");
      const hover = await stroke();
      if (appearance === "fluent-card-outline") assert.notEqual(hover, rest);
      await page.mouse.down();
      assert.ok(await matches(token + "Pressed"), appearance + " pressed");
      if (appearance === "fluent-card-outline") assert.notEqual(await stroke(), hover);
      await page.mouse.up();
      await page.mouse.move(0, 0);
      if (offset === 1) {
        await card.locator("input").check();
        await card.hover();
        assert.ok(await matches(token + "Selected"), appearance + " selected");
        assert.equal(await card.evaluate(el => getComputedStyle(el, "::after").borderWidth), "1px");
        if (appearance === "fluent-card-outline") assert.notEqual(await stroke(), hover);
      }
    }
  }
});

test("Table density sets scroll surface corners, separators, sort button height and row height", async () => {
  const sizes = await page.locator("table").evaluateAll(tables => tables.map(table => {
    const style = getComputedStyle(table);
    const container = getComputedStyle(table.parentElement!);
    const rows = table.querySelectorAll("tr");
    const row = getComputedStyle(rows[1]);
    return [container.borderRadius, container.boxShadow !== "none", style.fontSize, style.lineHeight,
      row.borderBottomWidth, table.querySelector("button")!.offsetHeight, rows[0].offsetHeight, rows[1].offsetHeight];
  }));
  assert.deepEqual(sizes, [
    ["12px", true, "14px", "20px", "1px", 44, 45, 45],
    ["8px", true, "14px", "20px", "1px", 34, 35, 35],
    ["4px", true, "12px", "16px", "0px", 24, 24, 24],
  ]);
});

test("Card actions support semantic links and keyboard controls, disabled actions remain at rest", async () => {
  const cases = [
    '<a href="#report" data-slot="card" class="block bg-card">Link</a>',
    '<div role="button" tabindex="0" data-slot="card" class="bg-card">Action</div>',
    '<div role="button" aria-disabled="true" tabindex="0" data-slot="card" class="bg-card">Disabled</div>',
  ];
  for (const markup of cases) {
    await page.locator("main").evaluate((root, html) => root.insertAdjacentHTML("beforeend", html), markup);
    const card = page.locator("[data-slot=card]").last();
    const background = () => card.evaluate(el => getComputedStyle(el).backgroundColor);
    const rest = await background();
    await card.hover();
    if (markup.includes("aria-disabled")) assert.equal(await background(), rest);
    else {
      assert.notEqual(await background(), rest);
      await page.keyboard.press("Tab");
      await card.focus();
      assert.equal(await card.evaluate(el => getComputedStyle(el).outlineWidth), "2px");
    }
  }
});
