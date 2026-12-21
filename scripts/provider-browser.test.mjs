import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { after, before, test } from "node:test";
import { createRequire } from "node:module";
import { workspace } from "./consumer-install.mjs";

const playground = join(workspace, "playground");
const require = createRequire(join(playground, "package.json"));
const { build } = require("vite");
const playwright = require("playwright");
const assets = join(playground, "dist/assets");
let browser, css;

before(async () => {
  css = readFileSync(join(assets, readdirSync(assets).find(name => /^playground-.*\.css$/.test(name))), "utf8");
  browser = await playwright.chromium.launch();
});
after(() => browser?.close());

// Evaluate the IIFE once per web part. Each evaluation gets a fresh copy of
// React, Fluent UI and Base UI, even though the source and build are identical.
async function bundle(provider, entry) {
  const section = provider === "FluentSectionProvider";
  const source = `
import { createRoot } from "react-dom/client";
import { useState } from "react";
import { webLightTheme, teamsDarkTheme } from "@fluentui/react-components";
import { ${provider} as Provider } from "${entry}";
import { Popover, PopoverTrigger, PopoverContent } from "./components/ui/popover";
import { FieldError } from "./components/ui/field";
import { Dialog, DialogTrigger, DialogContent, DialogTitle, DialogDescription } from "./components/ui/dialog";
const part = window.part;
const { id, prefix } = part;
const root = createRoot(document.getElementById(id), { identifierPrefix: prefix });
part.dispose = () => root.unmount();
function App() {
  const [dark, setDark] = useState(id === "a");
  part.switch = () => setDark(value => !value);
  const [open, setOpen] = useState(false);
  part.setOpen = setOpen;
  const editor = (
    <Popover>
      <PopoverTrigger>{id}</PopoverTrigger>
      <PopoverContent aria-label={id}>
        <input aria-label="Message" />
        <FieldError>Check the message</FieldError>
      </PopoverContent>
    </Popover>
  );
  return (
    <Provider theme={dark ? teamsDarkTheme : webLightTheme} dir={dark ? "rtl" : "ltr"}
      className="${provider === "FluentProvider" ? "fluent" : "panel"}" ${section ? "idPrefix={prefix}" : ""}>
      {part.modal ? (
        <Dialog {...(part.modal === "controlled" ? { open, onOpenChange: setOpen } : {})}>
          <DialogTrigger>Open {id}</DialogTrigger>
          <DialogContent>
            <DialogTitle>Project {id}</DialogTitle>
            <DialogDescription>Edit a note</DialogDescription>
            {editor}
          </DialogContent>
        </Dialog>
      ) : editor}
    </Provider>
  );
}
root.render(<App />);
`;
  const input = join(playground, "src/provider-fixture.tsx");
  const result = await build({
    root: playground, configFile: false, publicDir: false, logLevel: "error",
    plugins: [{
      name: "fixture",
      resolveId: id => id === input ? id : null,
      load: id => id === input ? source : null,
    }],
    resolve: { alias: { "@": join(playground, "src") } },
    build: { write: false, rolldownOptions: { input, output: { format: "iife" } } },
  });
  const chunk = result.output.find(chunk => chunk.isEntry);
  const bridge = Object.keys(chunk.modules).some(name => name.endsWith("/FluentSectionProvider.js"));
  assert.equal(bridge, section, entry);
  return chunk.code;
}

async function setup(t) {
  const page = await browser.newPage({ reducedMotion: "reduce" });
  page.setDefaultTimeout(4000);
  const errors = [];
  page.on("pageerror", e => errors.push(e.message));
  t.after(async () => {
    await page.close();
    assert.deepEqual(errors, []);
  });
  await page.setContent(`<!doctype html><html dir="ltr" class="host"><style>${css}</style>
    <body><button id="before">Before</button><div id="a"></div><div id="b"></div>
    <button id="after">After</button></body></html>`);
  return page;
}

async function mount(page, code, id, prefix, modal = false) {
  await page.evaluate(part => { window.part = part; }, { id, prefix, modal });
  await page.addScriptTag({ content: code });
  await page.locator("#" + id + " button").waitFor();
  return page.evaluateHandle(() => window.part);
}

const brand = node => getComputedStyle(node).getPropertyValue("--colorBrandBackground").trim();
const scheme = node => getComputedStyle(node).colorScheme;
const radii = node => {
  const style = getComputedStyle(node);
  return ["Large", "XLarge", "2XLarge"].map(size => style.getPropertyValue("--borderRadius" + size).trim());
};
const expectedRadii = ["6px", "8px", "12px"];
const trigger = (page, id) => page.locator("#" + id + " button");
const dispose = handle => handle.evaluate(part => part.dispose());
const hidden = el => Boolean(el.closest('[aria-hidden="true"], [inert]'));
const overflow = page => page.evaluate(() =>
  [document.documentElement, document.body].map(node => getComputedStyle(node).overflow));

test("a bare provider loses body portal tokens, the document export keeps them and restores html", async t => {
  for (const [name, entry] of [
    ["FluentProvider", "@fluentui/react-components"],
    ["FluentDocumentProvider", "@apvee/shadcn-ui-fluent"],
    ["FluentDocumentProvider", "@apvee/shadcn-ui-fluent/document"],
  ]) {
    const page = await setup(t);
    // Prevent the document scheme from masking a missing provider wrapper style.
    await page.addStyleTag({ content: "#a { color-scheme: normal }" });
    const instance = await mount(page, await bundle(name, entry), "a", "demo-");
    const button = trigger(page, "a");
    await button.click();
    const popup = page.locator("[data-slot=popover-content]");
    const expected = await button.evaluate(brand);
    assert.ok(expected);
    assert.equal(await popup.evaluate(brand), name === "FluentProvider" ? "" : expected);
    if (name === "FluentDocumentProvider") {
      assert.equal(await page.locator("html").getAttribute("dir"), "rtl");
      assert.equal(await page.locator("[data-apvee-section]").count(), 0);
      const checkScheme = async mode => {
        assert.equal(await page.locator("html").evaluate(scheme), mode);
        assert.equal(await button.evaluate(scheme), mode);
        assert.equal(await popup.locator("input").evaluate(scheme), mode);
        assert.deepEqual(await button.evaluate(radii), expectedRadii);
        assert.deepEqual(await popup.evaluate(radii), expectedRadii);
        const error = popup.locator("[data-slot=field-error]");
        const ink = await error.evaluate(el => getComputedStyle(el).color);
        assert.equal(ink, await button.evaluate(el => {
          const sample = el.appendChild(document.createElement("span"));
          sample.style.color = "var(--colorPaletteRedForeground1)";
          const value = getComputedStyle(sample).color;
          sample.remove();
          return value;
        }));
        return ink;
      };
      const darkInk = await checkScheme("dark");
      await instance.evaluate(part => part.switch());
      await page.waitForFunction(() => document.documentElement.dir === "ltr");
      assert.notEqual(await checkScheme("light"), darkInk);
    }
    await dispose(instance);
    assert.equal(await page.locator("html").getAttribute("class"), "host");
    assert.equal(await page.locator("html").getAttribute("dir"), "ltr");
    assert.equal(await page.locator("html").evaluate(scheme), "normal");
  }
});

test("independent sections preserve Tab re-entry, popup identity, references and sibling ownership on disposal", async t => {
  const code = await bundle("FluentSectionProvider", "@apvee/shadcn-ui-fluent/section");
  // Negative control. A fresh Fluent module graph may start at the same
  // counter, so both roots target one theme sheet without a Fluent prefix.
  const unprefixed = await setup(t);
  for (const id of ["a", "b"]) await mount(unprefixed, code, id);
  const owners = await unprefixed.locator(".fui-FluentProvider").evaluateAll(els =>
    els.map(el => [...el.classList].find(name => name.startsWith("fui-FluentProvider") && name !== "fui-FluentProvider")));
  assert.equal(owners.length, 2);
  assert.ok(owners[0]);
  assert.equal(owners[0], owners[1]);

  for (const first of ["a", "b"]) {
    const page = await setup(t);
    const parts = {};
    for (const id of ["a", "b"]) parts[id] = await mount(page, code, id, id + "-");
    await page.locator("#after").focus();
    for (const id of ["b", "a"]) {
      await page.keyboard.press("Shift+Tab");
      assert.ok(await trigger(page, id).evaluate(el => el === document.activeElement));
    }
    const last = first === "a" ? "b" : "a";
    const sibling = await trigger(page, last).evaluate(brand);
    for (const id of [first, last]) {
      const button = trigger(page, id);
      await button.click();
      const popup = page.locator("[data-slot=popover-content]");
      const input = popup.locator("input");
      await input.fill("Keep");
      const node = await input.elementHandle();
      const initial = await popup.evaluate(brand);
      assert.ok(initial);
      assert.equal(initial, await button.evaluate(brand));
      assert.deepEqual(await button.evaluate(radii), expectedRadii);
      assert.deepEqual(await popup.evaluate(radii), expectedRadii);
      assert.equal(await button.evaluate(scheme), id === "a" ? "dark" : "light");
      assert.equal(await input.evaluate(scheme), id === "a" ? "dark" : "light");
      assert.equal(await page.locator("html").getAttribute("class"), "host");
      assert.equal(await page.locator("#before").evaluate(brand), "");
      assert.equal(await page.locator("#before").evaluate(scheme), "normal");
      const errors = await page.evaluate(() => {
        const ids = [...document.querySelectorAll("[id]")].map(el => el.id);
        const invalid = ids.filter((id, i) => ids.indexOf(id) !== i);
        for (const attr of ["aria-controls", "aria-labelledby", "aria-describedby", "for"]) {
          for (const el of document.querySelectorAll("[" + attr + "]")) {
            for (const ref of el.getAttribute(attr).split(/\s+/)) {
              if (!document.getElementById(ref)) invalid.push(ref);
            }
          }
        }
        return invalid;
      });
      assert.deepEqual(errors, []);
      const controls = await button.getAttribute("aria-controls");
      assert.ok(controls.includes(id + "-"));
      assert.equal(controls, await popup.getAttribute("id"));
      assert.equal(await popup.getAttribute("aria-label"), id);
      await parts[id].evaluate(part => part.switch());
      await page.waitForFunction(value =>
        getComputedStyle(document.querySelector("[data-slot=popover-content]"))
          .getPropertyValue("--colorBrandBackground").trim() !== value, initial);
      assert.equal(await popup.evaluate(brand), await button.evaluate(brand));
      assert.deepEqual(await popup.evaluate(radii), expectedRadii);
      assert.equal(await input.evaluate(scheme), id === "a" ? "light" : "dark");
      assert.ok(await node.evaluate(el => el.isConnected && el.value === "Keep"));
      await dispose(parts[id]);
      assert.equal(await page.locator("[data-base-ui-portal][data-apvee-section]").count(), id === first ? 1 : 0);
      assert.equal(await page.locator('style[id^="' + id + '-fui-FluentProvider"]').count(), 0);
      if (id === first) assert.equal(await trigger(page, last).evaluate(brand), sibling);
    }
  }
});

async function mountControlledDialogs(page) {
  const code = await bundle("FluentSectionProvider", "@apvee/shadcn-ui-fluent/section");
  const parts = {};
  for (const id of ["a", "b"]) parts[id] = await mount(page, code, id, id + "-", "controlled");
  return parts;
}

test("the host hands off controlled dialogs between independent sections without unmounting either root", async t => {
  const page = await setup(t);
  const parts = await mountControlledDialogs(page);
  const baseline = await overflow(page);
  const host = page.locator("#before");
  for (const id of ["a", "b", "a"]) {
    const button = trigger(page, id);
    await button.focus();
    await parts[id].evaluate(part => part.setOpen(true));
    await page.waitForFunction(() => document.activeElement.closest("[data-slot=dialog-content]"));
    const dialog = page.locator("[data-slot=dialog-content]");
    assert.equal(await dialog.count(), 1);
    assert.equal(await dialog.evaluate(hidden), false);
    assert.equal(await page.getByRole("dialog", { name: "Project " + id }).count(), 1);
    assert.equal(await dialog.evaluate(brand), await button.evaluate(brand));
    assert.equal(await host.evaluate(hidden), true);
    await page.keyboard.press("Tab");
    assert.ok(await dialog.evaluate(el => el.contains(document.activeElement)));

    await parts[id].evaluate(part => part.setOpen(false));
    await page.waitForFunction(id => !document.querySelector("[data-slot=dialog-content]") &&
      document.activeElement === document.querySelector("#" + id + " button"), id);
    assert.equal(await host.evaluate(hidden), false);
    for (const root of ["a", "b"]) assert.equal(await trigger(page, root).evaluate(hidden), false);
    assert.deepEqual(await overflow(page), baseline);
  }
  for (const part of Object.values(parts)) await dispose(part);
});

test("closing all controlled dialogs after overlapping requests restores host access", async t => {
  const page = await setup(t);
  const parts = await mountControlledDialogs(page);
  const baseline = await overflow(page);
  // Only test recovery. A dialog can be mounted but absent from the accessibility tree.
  for (const [id, open] of [["a", true], ["b", true], ["b", false], ["a", false]]) {
    await parts[id].evaluate((part, open) => part.setOpen(open), open);
    await page.waitForFunction(({ id, open }) => [...document.querySelectorAll("[data-slot=dialog-title]")]
      .some(title => title.textContent === "Project " + id) === open, { id, open });
  }
  const host = page.locator("#before");
  assert.equal(await host.evaluate(hidden), false);
  for (const id of ["a", "b"]) assert.equal(await trigger(page, id).evaluate(hidden), false);
  await host.focus();
  assert.equal(await page.evaluate(() => document.activeElement.id), "before");
  assert.deepEqual(await overflow(page), baseline);
  for (const part of Object.values(parts)) await dispose(part);
});

test("disposing a section with a nested modal releases the host for the next root", async t => {
  const code = await bundle("FluentSectionProvider", "@apvee/shadcn-ui-fluent");
  for (const first of ["a", "b"]) {
    const page = await setup(t);
    const parts = {};
    for (const id of ["a", "b"]) parts[id] = await mount(page, code, id, id + "-", true);
    const baseline = await overflow(page);
    for (const id of [first, first === "a" ? "b" : "a"]) {
      const open = trigger(page, id);
      await open.click();
      const dialog = page.getByRole("dialog", { name: "Project " + id });
      await dialog.getByRole("button", { name: id, exact: true }).click();
      const input = page.getByRole("textbox", { name: "Message" });
      await input.fill("Note");
      assert.equal(await input.evaluate(brand), await open.evaluate(brand));
      assert.ok(await dialog.evaluate(el => ["aria-labelledby", "aria-describedby"].every(name =>
        el.contains(document.getElementById(el.getAttribute(name))))));
      await dispose(parts[id]);
      await page.waitForFunction(() => !document.querySelector('[data-slot="dialog-content"], [data-slot="popover-content"]'));
      await page.locator("#before").focus();
      assert.equal(await page.evaluate(() => document.activeElement.id), "before");
      assert.deepEqual(await overflow(page), baseline);
    }
  }
});
