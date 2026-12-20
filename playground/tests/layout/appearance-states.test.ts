import assert from "node:assert/strict";
import { test } from "node:test";
import { typographyStyles } from "@fluentui/react-theme";
import { layoutFixture, withProvider } from "../fixtures/layout-fixture.ts";

test("the complete Fluent type scale and semantic content follow the nearest provider", async t => {
  const roles = Object.keys(typographyStyles);
  const samples = roles.map(name => `<span class="fluent-type-${name.replace(/[A-Z0-9]/g, c => "-" + c.toLowerCase())}">A</span>`).join("");
  const html = `<div class="fluent">
    <section>${samples}</section>
    <article class="fluent-typography">
      <h1>A</h1><h2>B</h2><h3>C</h3><h4>D</h4><h5>E</h5><h6>F</h6>
      <p>Body</p><p class="text-xl text-muted-foreground">Lead</p><blockquote>Quote</blockquote>
      <ul><li>List</li></ul><table><tbody><tr><th>Title</th><td>Cell</td></tr></tbody></table>
      <div class="text-lg font-semibold">Large</div><small>Small</small><code>Code</code>
    </article>
    <div data-token-boundary style="--fontSizeHero800:35px;--colorStatusSuccessBackground1:rgb(8 65 34)">
      <b class="fluent-type-title-1">Title</b><i class="fluent-status-success">Done</i>
    </div>
  </div><aside class="fluent-typography"><h1>Nova</h1></aside>`;
  const { browser, css } = await layoutFixture(html);
  t.after(() => browser.close());
  const page = await browser.newPage();
  await page.setContent(`<!doctype html><style>${css}</style>${withProvider(html)}`);
  const result = await page.evaluate(styles => {
    const read = (el: Element) => {
      const css = getComputedStyle(el);
      return [css.fontSize, css.lineHeight, css.fontWeight, css.fontFamily];
    };
    const part = document.querySelector("section")!;
    const expected = Object.entries(styles).map(([name, style]) => {
      const probe = part.appendChild(document.createElement("span"));
      Object.assign(probe.style, style);
      const entry = [name, read(probe)];
      probe.remove();
      return entry;
    });
    return {
      expected: Object.fromEntries(expected), roles: [...part.children].map(read),
      semantic: [...document.querySelectorAll("article :is(h1,h2,h3,h4,h5,h6,p,blockquote,li,th,td,div,small)")].map(read),
      local: read(document.querySelector("b")!)[0], status: getComputedStyle(document.querySelector("i")!).backgroundColor,
      outside: read(document.querySelector("aside h1")!)[0],
    };
  }, typographyStyles);
  assert.deepEqual(result.roles, roles.map(name => result.expected[name]));
  assert.deepEqual(result.semantic, ["title1", "title2", "title3", "subtitle1", "subtitle2", "body1Strong",
    "body1", "body2", "body1", "body1", "body1Strong", "body1", "subtitle2", "caption1"].map(name => result.expected[name]));
  assert.equal(result.local, "35px");
  assert.equal(result.status, "rgb(8, 65, 34)");
  assert.notEqual(result.outside, result.expected.title1[0]);
});

test("selection fields keep their Fluent bottom stroke and background on hover", async t => {
  const frame = "border border-input rounded-lg";
  const select = `${frame} bg-transparent dark:bg-input/30 dark:hover:bg-input/50`;
  const html = `<main class="fluent dark">
    ${["", "fluent-field-underline"].map(appearance => `
      <div data-slot="input-group" class="${frame} ${appearance}"><input role="combobox"></div>
      <div data-slot="combobox-chips" class="${frame} ${appearance}"><input></div>
      <button data-slot="select-trigger" class="${select} ${appearance}">Select</button>
      <div data-slot="native-select-wrapper" class="${appearance}"><select data-slot="native-select" class="${select}"><option>Native</option></select></div>
    `).join("")}
    <div data-slot="input-group" class="${frame} fluent-field-underline"><input></div>
  </main>`;
  const { browser, css } = await layoutFixture(html);
  t.after(() => browser.close());
  const page = await browser.newPage();
  await page.setContent(`<!doctype html><style>${css}</style>${withProvider(html)}`);
  const rest = "rgb(97, 97, 97)", hover = "rgb(87, 87, 87)";
  const expected = {
    "native-select": [rest, rest],
    "input-group": [hover, rest, hover], // Combobox outline, Combobox underline, plain group underline.
    "combobox-chips": [hover, rest],
    "select-trigger": [hover, rest],
  };
  for (const [slot, colors] of Object.entries(expected)) {
    const fields = await page.locator(`[data-slot="${slot}"]`).all();
    assert.equal(fields.length, colors.length);
    for (const [index, field] of fields.entries()) {
      const read = () => field.evaluate(el => {
        const style = getComputedStyle(el);
        return [style.borderBottomColor, style.backgroundColor, style.borderRadius];
      });
      const [bottom, ...surface] = await read();
      assert.equal(bottom, rest);
      await field.hover();
      assert.deepEqual(await read(), [colors[index], ...surface], `${slot} ${index}`);
    }
  }
});

test("focusing an appearance preserves its frame and nested selections stay local", async t => {
  const html = `<main class="fluent">
    <div data-slot="input-group" class="fluent-field-underline border border-input rounded-lg"><input data-slot="input-group-control"></div>
    <div data-slot="input-group" class="fluent-field-filled-darker border border-input rounded-lg"><input data-slot="input-group-control"></div>
    <div data-slot="card" class="bg-card" id="parent"><div data-slot="card" class="bg-card" id="child"><input type="checkbox" checked data-card-selection></div></div>
    <table><tbody><tr data-slot="table-row" id="outer"><td data-slot="table-cell">
      <table><tbody><tr data-slot="table-row"><td data-slot="table-cell"><button aria-expanded="true">Open</button></td></tr></tbody></table>
    </td></tr></tbody></table>
    <button disabled data-slot="trace-collapsible-trigger" class="cursor-pointer"><span data-slot="trace-line" class="in-[a,button]:cursor-pointer">Trace</span></button>
  </main>`;
  const { browser, css } = await layoutFixture(html);
  t.after(() => browser.close());
  const page = await browser.newPage();
  await page.setContent(`<!doctype html><style>${css}</style>${withProvider(html)}`);
  for (const group of await page.locator("[data-slot=input-group]").all()) {
    await group.locator("input").focus();
    assert.equal(await group.evaluate(el => getComputedStyle(el).borderTopColor), "rgba(0, 0, 0, 0)");
  }
  assert.equal(await page.locator("#parent").evaluate(el => getComputedStyle(el, "::after").content), "none");
  assert.equal(await page.locator("#child").evaluate(el => getComputedStyle(el).position), "relative");
  assert.equal(await page.locator("#outer").evaluate(el => getComputedStyle(el).backgroundColor), "rgba(0, 0, 0, 0)");
  for (const item of await page.locator("button:disabled, [data-slot=trace-line]").all()) {
    assert.notEqual(await item.evaluate(el => getComputedStyle(el).cursor), "pointer");
  }
});

test("custom actions take hover, press, disabled and keyboard focus from their provider", async t => {
  const html = `<main class="fluent" style="
    --colorNeutralBackground1Hover:#111;--colorNeutralBackground1Pressed:#222;
    --colorNeutralStroke1Hover:#333;--colorNeutralStroke1Pressed:#444;
    --colorNeutralForegroundDisabled:#555;--colorStrokeFocus2:#666;
    --colorBrandForegroundLinkHover:#777;--colorBrandForegroundLinkPressed:#888">
    <button class="border fluent-border-interactive fluent-interactive fluent-focus-inset">Save</button>
    <button class="fluent-interactive-subtle" disabled>Cancel</button>
    <a class="fluent-link fluent-focus" href="#help">Help</a>
  </main>`;
  const { browser, css } = await layoutFixture(html);
  t.after(() => browser.close());
  const page = await browser.newPage();
  await page.setContent(`<!doctype html><style>${css}</style>${withProvider(html)}`);
  const save = page.locator("button:enabled");
  const link = page.locator("a");
  const colors = () => save.evaluate(el => {
    const style = getComputedStyle(el);
    return [style.backgroundColor, style.borderTopColor];
  });
  // WebKit on macOS uses Option+Tab to include buttons in sequential navigation.
  const optionTab = process.platform === "darwin" && browser.browserType().name() === "webkit";
  await page.keyboard.press(optionTab ? "Alt+Tab" : "Tab");
  assert.ok(await save.evaluate(el => el.matches(":focus-visible")));
  assert.deepEqual(await save.evaluate(el => [getComputedStyle(el).outlineColor, getComputedStyle(el).outlineOffset]),
    ["rgb(102, 102, 102)", "-2px"]);
  await save.hover();
  assert.deepEqual(await colors(), ["rgb(17, 17, 17)", "rgb(51, 51, 51)"]);
  await page.mouse.down();
  assert.deepEqual(await colors(), ["rgb(34, 34, 34)", "rgb(68, 68, 68)"]);
  await page.mouse.up();
  assert.equal(await page.locator("button:disabled").evaluate(el => getComputedStyle(el).color), "rgb(85, 85, 85)");
  await link.hover();
  assert.equal(await link.evaluate(el => getComputedStyle(el).color), "rgb(119, 119, 119)");
  await page.mouse.down();
  assert.equal(await link.evaluate(el => getComputedStyle(el).color), "rgb(136, 136, 136)");
  await page.mouse.up();
});
