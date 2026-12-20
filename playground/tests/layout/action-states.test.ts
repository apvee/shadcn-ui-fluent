import assert from "node:assert/strict";
import { after, before, beforeEach, test } from "node:test";
import type { Browser, Page } from "playwright";
import { layoutFixture, withProvider } from "../fixtures/layout-fixture.ts";

const items = ["dropdown-menu-item", "context-menu-checkbox-item", "menubar-radio-item", "select-item", "combobox-item", "command-item"];
const menu = "cursor-default focus:bg-accent focus:text-accent-foreground data-disabled:opacity-50";
const toggle = "bg-transparent hover:bg-muted hover:text-foreground aria-pressed:bg-muted disabled:opacity-50";
const html = `<main class="fluent" style="
  --colorNeutralBackground1Hover:#111;--colorNeutralBackground1Pressed:#222;
  --colorNeutralForeground1Hover:#333;--colorNeutralForeground2Hover:#444;
  --colorNeutralForeground1Pressed:#555;--colorNeutralForeground2Pressed:#666;
  --colorNeutralForegroundDisabled:#777;--colorStatusDangerBackground1:#888;
  --colorStatusDangerBackground2:#999;--colorStatusDangerForeground1:#aaa;--colorStatusDangerForeground2:#bbb;
  --colorSubtleBackgroundSelected:#ccc;--colorNeutralBackground1Selected:#ddd;
  --colorSubtleBackgroundHover:#eee;--colorSubtleBackgroundPressed:#fff">
  ${items.map(slot => `<div data-slot="${slot}" tabindex="-1" class="${slot === "command-item"
    ? "cursor-default data-selected:bg-muted data-selected:text-foreground"
    : slot === "combobox-item" ? "cursor-default data-highlighted:bg-accent data-highlighted:text-accent-foreground" : menu}">${slot}</div>`).join("")}
  <div data-slot="dropdown-menu-sub-trigger" data-popup-open class="data-popup-open:bg-accent">More</div>
  <div data-slot="context-menu-item" id="danger" tabindex="-1" data-variant="destructive"
    class="${menu} data-[variant=destructive]:text-destructive data-[variant=destructive]:focus:bg-destructive/10 data-[variant=destructive]:focus:text-destructive">Delete</div>
  <div data-slot="menubar-item" id="disabled" data-disabled class="${menu}">Unavailable</div>
  <button data-slot="toggle" aria-pressed="true" class="${toggle}">Toggle</button>
  <button data-slot="toggle-group-item" aria-pressed="true" class="${toggle} border-input">Outline</button>
  <button data-slot="toggle" disabled aria-pressed="true" class="${toggle}">Disabled</button>
  <button data-slot="toggle" id="custom" class="bg-transparent border-input hover:bg-[#123456] cursor-wait">Custom</button>
  <button data-slot="carousel-next" class="group/button border border-border rounded-full bg-background hover:bg-muted hover:text-foreground -right-12">Next</button>
  ${["horizontal", "vertical"].map(dir => `<div data-slot="tabs" data-orientation="${dir}" class="group/tabs">
    <div data-slot="tabs-list" data-variant="line">
      <button data-slot="tabs-trigger" data-orientation="${dir}" data-active class="relative after:absolute after:bg-foreground group-data-horizontal/tabs:after:inset-x-0 group-data-horizontal/tabs:after:bottom-[-5px] group-data-horizontal/tabs:after:h-0.5 group-data-vertical/tabs:after:inset-y-0 group-data-vertical/tabs:after:-right-1 group-data-vertical/tabs:after:w-0.5">Example tab</button>
    </div>
  </div>`).join("")}
  <div data-slot="tabs-list" data-variant="line">
    <button data-slot="tabs-trigger" data-active disabled class="after:bg-foreground disabled:opacity-50">Tab</button>
  </div>
</main>`;

let page: Page;
let browser: Browser;
let content: string;
before(async () => {
  const fixture = await layoutFixture(html);
  browser = fixture.browser;
  page = await browser.newPage();
  content = `<!doctype html><style>${fixture.css}</style>${withProvider(html)}`;
});
beforeEach(async () => {
  await page.mouse.move(900, 600);
  await page.setContent(content);
});
after(async () => { await browser?.close(); });

const colors = (selector: string) => page.locator(selector).evaluate(el => {
  const { backgroundColor, color } = getComputedStyle(el);
  return [backgroundColor, color];
});

test("menu and listbox actions distinguish hover, press and disabled states", async () => {
  for (const [i, slot] of items.entries()) {
    const selector = `[data-slot="${slot}"]`;
    await page.locator(selector).hover();
    assert.deepEqual(await colors(selector), ["rgb(17, 17, 17)", i < 3 ? "rgb(68, 68, 68)" : "rgb(51, 51, 51)"], slot);
    await page.mouse.down();
    const pressed = await colors(selector);
    await page.mouse.up();
    assert.deepEqual(pressed, ["rgb(34, 34, 34)", i < 3 ? "rgb(102, 102, 102)" : "rgb(85, 85, 85)"], slot);
  }
  await page.locator("#disabled").hover();
  assert.equal((await colors("#disabled"))[1], "rgb(119, 119, 119)");
  assert.equal(await page.locator("#disabled").evaluate(el => getComputedStyle(el).opacity), "1");
});

test("keyboard highlights include open submenus, command selection and destructive focus", async () => {
  const command = "[data-slot=command-item]";
  await page.locator(command).evaluate(el => el.setAttribute("data-selected", "false"));
  assert.equal((await colors(command))[0], "rgba(0, 0, 0, 0)");
  await page.locator(command).evaluate(el => el.setAttribute("data-selected", "true"));
  assert.deepEqual(await colors(command), ["rgb(17, 17, 17)", "rgb(51, 51, 51)"]);
  assert.deepEqual(await colors("[data-popup-open]"), ["rgb(17, 17, 17)", "rgb(68, 68, 68)"]);
  await page.locator("#danger").focus();
  assert.deepEqual(await colors("#danger"), ["rgb(136, 136, 136)", "rgb(170, 170, 170)"]);
  await page.locator("#danger").hover();
  await page.mouse.down();
  const pressed = await colors("#danger");
  await page.mouse.up();
  assert.deepEqual(pressed, ["rgb(153, 153, 153)", "rgb(187, 187, 187)"]);
});

test("checked toggles use selected tokens until hovered or pressed", async () => {
  const subtle = "[data-slot=toggle][aria-pressed]:enabled";
  assert.equal((await colors(subtle))[0], "rgb(204, 204, 204)");
  assert.equal((await colors("[data-slot=toggle-group-item]"))[0], "rgb(221, 221, 221)");
  assert.equal((await colors("[data-slot=toggle]:disabled"))[1], "rgb(119, 119, 119)");
  await page.locator(subtle).hover();
  assert.equal((await colors(subtle))[0], "rgb(238, 238, 238)");
  await page.mouse.down();
  const pressed = await colors(subtle);
  await page.mouse.up();
  assert.equal(pressed[0], "rgb(255, 255, 255)");
});

test("default carousel arrows use subtle buttons and disabled line tabs keep a visible indicator", async () => {
  const next = "[data-slot=carousel-next]";
  await page.locator(next).hover();
  assert.equal((await colors(next))[0], "rgb(238, 238, 238)");
  assert.equal(await page.locator(next).evaluate(el => getComputedStyle(el).borderTopColor), "rgba(0, 0, 0, 0)");
  await page.mouse.down();
  const pressed = await colors(next);
  await page.mouse.up();
  assert.equal(pressed[0], "rgb(255, 255, 255)");
  assert.equal(await page.locator("[data-active]:disabled").evaluate(el => getComputedStyle(el, "::after").backgroundColor), "rgb(119, 119, 119)");
});

test("selected options and checked items retain their surface until highlighted or disabled", async () => {
  for (const [slot, attr] of [["select-item", "aria-selected"], ["combobox-item", "data-selected"], ["context-menu-checkbox-item", "aria-checked"]]) {
    const selector = `[data-slot="${slot}"]`;
    const item = page.locator(selector);
    await item.evaluate((el, attr) => el.setAttribute(attr, "true"), attr);
    assert.equal((await colors(selector))[0], "rgb(221, 221, 221)", slot);
    await item.hover();
    assert.equal((await colors(selector))[0], "rgb(17, 17, 17)", slot);
    await item.evaluate(el => el.setAttribute("aria-disabled", "true"));
    assert.equal((await colors(selector))[0], "rgba(0, 0, 0, 0)", slot);
  }
});

test("forced colors keep disabled line indicators and highlighted commands legible", async () => {
  await page.emulateMedia({ forcedColors: "active" });
  try {
    await page.locator("[data-slot=command-item]").hover();
    assert.deepEqual(await page.evaluate(() => {
      const probe = document.createElement("span");
      probe.style.cssText = "color:GrayText;background:Highlight;forced-color-adjust:none";
      document.body.append(probe);
      return [
        getComputedStyle(document.querySelector("[data-active]:disabled")!, "::after").backgroundColor === getComputedStyle(probe).color,
        getComputedStyle(document.querySelector("[data-slot=command-item]")!).backgroundColor === getComputedStyle(probe).backgroundColor,
      ];
    }), [true, true]);
  } finally {
    await page.emulateMedia({ forcedColors: "none" });
  }
});

test("line tab indicators use Fluent medium insets at the logical leading or bottom edge", async () => {
  const horizontal = page.locator("[data-orientation=horizontal] button");
  const vertical = page.locator("[data-orientation=vertical] button");
  assert.deepEqual(await horizontal.evaluate(el => {
    const css = getComputedStyle(el, "::after");
    return [css.insetInlineStart, css.insetInlineEnd, css.bottom, css.height, parseFloat(css.borderRadius) > 0];
  }), ["12px", "12px", "0px", "3px", true]);
  for (const dir of ["ltr", "rtl"]) {
    assert.deepEqual(await vertical.evaluate((el, dir) => {
      el.setAttribute("dir", dir);
      const css = getComputedStyle(el, "::after");
      return [css.insetInlineStart, css.top, css.bottom, css.width];
    }, dir), ["0px", "8px", "8px", "3px"]);
  }
});

test("explicit hover and cursor utilities take precedence on outline toggles", async () => {
  await page.locator("#custom").hover();
  assert.equal((await colors("#custom"))[0], "rgb(18, 52, 86)");
  assert.equal(await page.locator("#custom").evaluate(el => getComputedStyle(el).cursor), "wait");
});
