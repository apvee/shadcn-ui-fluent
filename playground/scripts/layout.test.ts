import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { after, before, beforeEach, test } from "node:test";
import { chromium, firefox, webkit, type Browser, type Page } from "playwright";
import { compile } from "tailwindcss";

// Compile classes a consumer might use but the Playground does not scan.
const fixtures = [
  ["dialog-content", "max-w-[calc(100%-2rem)] sm:max-w-sm md:max-w-2xl p-4 gap-4 px-0 gap-y-12", "maxWidth paddingLeft rowGap"],
  ["dialog-footer", "p-0 md:p-4", "paddingLeft paddingTop"],
  ["alert-dialog-content", "p-4 data-[size=default]:sm:max-w-sm data-[size=default]:md:max-w-2xl", "maxWidth", 'data-size="default"'],
  ["sheet-content", "data-[side=right]:w-3/4 data-[side=right]:sm:max-w-sm data-[side=right]:md:w-96", "width", 'data-side="right"'],
  ["sheet-content", "data-[side=bottom]:h-auto data-[side=bottom]:md:h-96", "height", 'data-side="bottom"'],
  ["button", "group/button h-9 px-2.5 md:h-12 pl-6", "height paddingLeft"],
  ["button", "group/button size-9 md:size-16", "height width"],
  ["field", "flex flex-col gap-6", "rowGap"],
  ["field-label", "font-bold text-lg leading-8 py-4", "fontWeight lineHeight paddingTop"],
  ["input", "px-2.5 md:px-6", "paddingLeft"],
  ["textarea", "min-h-16 md:min-h-24", "minHeight", "", "textarea"],
  ["select-trigger", "w-fit md:w-16", "width"],
  ["badge", "px-2 pl-6", "paddingLeft"],
  ["toast-content", "p-4 px-6", "paddingRight"],
  ["accordion-trigger", "py-2.5 px-0", "paddingLeft"],
  ["table-head", "h-24 px-8", "height paddingLeft"],
  ["table-cell", "p-8", "paddingLeft paddingBottom"],
] as const;
const html = fixtures.map(([slot, classes, , attrs = "", tag = "div"]) =>
  `<${tag} data-slot="${slot}" class="${classes}" ${attrs}>OK</${tag}>`).join("") + `
  <div data-slot="dialog-content" class="relative p-4 px-0">
    <div data-slot="dialog-header"><h2>Title</h2></div>
    <button data-slot="dialog-close" class="absolute top-2 right-2 size-7">×</button>
  </div>
  <div data-slot="sheet-content" class="relative">
    <div data-slot="sheet-header" class="p-4 px-0"><h2>Title</h2></div>
    <button data-slot="sheet-close" class="absolute top-3 right-3 size-7">×</button>
  </div>
  <div data-slot="alert-dialog-content" class="group/alert-dialog-content" data-size="sm" style="width:300px">
    <div data-slot="alert-dialog-footer" class="grid group-data-[size=sm]/alert-dialog-content:grid-cols-2 md:group-data-[size=sm]/alert-dialog-content:grid-cols-1">
      <button class="group/button inline-flex items-center whitespace-nowrap h-8 px-2.5">Cancel</button>
      <button class="group/button inline-flex items-center whitespace-nowrap h-8 px-2.5">Remove this payment method</button>
    </div>
  </div>
  <section style="display:flex;gap:8px;width:180px">
    <button data-slot="button" class="group/button shrink-0 w-32 h-8 px-2.5">OK</button>
    <button data-slot="button" class="group/button shrink-0 w-32 h-8 px-2.5">OK</button>
  </section>
  <footer data-slot="dialog-footer" class="flex" style="width:180px">
    <button class="group/button inline-flex items-center shrink-0 whitespace-nowrap h-auto min-h-8 md:h-12 px-2.5">Save changes</button>
    <button class="group/button inline-flex items-center shrink-0 whitespace-nowrap h-8 px-2.5">Save a copy and return to the previous screen</button>
  </footer>
  <div data-slot="sidebar-wrapper" style="--sidebar-width:16rem">
    <div data-slot="sidebar" style="width:var(--sidebar-width)"></div>
  </div>
  <div dir="rtl">
    <div class="group/menu-item relative">
      <button data-sidebar="menu-button" class="flex w-full p-2 group-has-data-[sidebar=menu-action]/menu-item:pr-8"><span class="w-full">Settings</span></button>
      <button data-sidebar="menu-action" class="absolute right-1 w-5">+</button>
    </div>
    <div role="menuitemcheckbox" data-slot="dropdown-menu-checkbox-item" data-inset="true"
         class="relative flex items-center py-1 pr-8 pl-1.5 data-inset:pl-7" style="width:184px">
      <span class="absolute right-2 size-4"></span><span class="w-full">התראות על כל ההודעות החדשות</span>
    </div>
  </div>`;

let browser: Browser;
let page: Page;
before(async () => {
  const local = (file: string) => readFileSync(new URL("../../theme/css/" + file, import.meta.url), "utf8");
  const tailwind = (file: string) => readFileSync(new URL(import.meta.resolve("tailwindcss/" + file)), "utf8");
  const compiler = await compile([
    "@layer theme, base, components, utilities;",
    `@layer theme { ${tailwind("theme.css")} }`,
    `@layer base { ${tailwind("preflight.css")} }`,
    "@layer utilities { @tailwind utilities; }",
    ...Array.from(local("tailwind.css").matchAll(/@import "\.\/(.+?)";/g), m => local(m[1])),
  ].join("\n"));
  const css = compiler.build(Array.from(html.matchAll(/class="([^"]+)"/g), m => m[1].split(" ")).flat());
  const engine = { chromium, firefox, webkit }[process.env.LAYOUT_BROWSER ?? "chromium"];
  assert.ok(engine, "Expected chromium, firefox or webkit");
  browser = await engine.launch();
  page = await browser.newPage();
  await page.setContent(`<!doctype html><style>${css}</style><main></main>`);
});
beforeEach(async () => {
  await page.evaluate(html => {
    document.documentElement.style.removeProperty("font-size");
    const root = document.querySelector("main")!;
    root.removeAttribute("dir");
    root.className = "fluent";
    root.innerHTML = html;
  }, html);
});
after(async () => { await browser?.close(); });

test("Fluent preserves application sizing, directional spacing and responsive variants", async () => {
  for (const width of [390, 768, 1100]) {
    await page.setViewportSize({ width, height: 900 });
    const read = (scope: string) => page.evaluate(({ scope, props }) => {
      const root = document.querySelector("main")!;
      root.className = scope;
      return props.map((keys, i) => {
        const node = root.children[i];
        const style = getComputedStyle(node);
        return [node.getAttribute("data-slot"), ...keys.split(" ").map(key => style[key as keyof CSSStyleDeclaration])];
      });
    }, { scope, props: fixtures.map(f => f[2]) });
    const nova = await read("");
    if (width >= 768) {
      assert.deepEqual(nova[0], ["dialog-content", "672px", "0px", "48px"]);
      assert.deepEqual(nova[1], ["dialog-footer", "16px", "16px"]);
      assert.deepEqual(nova[11], ["select-trigger", "64px"]);
    }
    assert.deepEqual(await read("fluent"), nova, `Consumer styles at ${width}px`);
  }
});

test("explicit button widths survive flex pressure", async () => {
  assert.deepEqual(await page.locator("section button").evaluateAll(nodes =>
    nodes.map(node => node.getBoundingClientRect().width)), [128, 128]);
});

test("footer actions preserve responsive heights and grow for translated text", async () => {
  for (const width of [390, 1100]) {
    await page.setViewportSize({ width, height: 900 });
    const [save, long] = await page.evaluate(() => {
      return Array.from(document.querySelectorAll("footer button"), el => {
        const box = el.getBoundingClientRect();
        const text = document.createRange();
        text.selectNodeContents(el);
        const label = text.getBoundingClientRect();
        const footer = el.parentElement!.getBoundingClientRect();
        return { height: box.height, lines: text.getClientRects().length,
          fits: box.left >= footer.left && box.right <= footer.right && label.top >= box.top && label.bottom <= box.bottom };
      });
    });
    assert.deepEqual(save, { height: width >= 768 ? 48 : 32, lines: 1, fits: true });
    assert.ok(long.lines > 1 && long.fits, JSON.stringify(long));
  }
});

test("sidebar inherits the configured width at every root size", async () => {
  for (const rem of [16, 20, 32]) {
    const width = await page.evaluate(rem => {
      document.documentElement.style.fontSize = rem + "px";
      return document.querySelector("[data-slot=sidebar]")!.getBoundingClientRect().width;
    }, rem);
    assert.equal(width, rem * 16);
  }
});

test("RTL menu indicators and sidebar actions stay clear of labels", async () => {
  for (const rem of [16, 20, 32]) {
    const gaps = await page.evaluate(async rem => {
      document.documentElement.style.fontSize = rem + "px";
      const [check, label] = document.querySelectorAll("[role=menuitemcheckbox] > span");
      const action = document.querySelector("[data-sidebar=menu-action]")!;
      const text = document.querySelector("[data-sidebar=menu-button] > span")!;
      await Promise.allSettled(document.getAnimations().map(a => a.finished));
      return [label.getBoundingClientRect().left - check.getBoundingClientRect().right,
        text.getBoundingClientRect().left - action.getBoundingClientRect().right];
    }, rem);
    assert.ok(gaps.every(gap => gap >= 0), `Overlap at ${rem}px root, gaps ${gaps}`);
  }
});

test("close targets keep clear of titles with zero horizontal padding", async () => {
  for (const dir of ["ltr", "rtl"]) {
    for (const rem of [16, 32]) {
      const gaps = await page.evaluate(({ dir, rem }) => {
        document.documentElement.style.fontSize = rem + "px";
        const root = document.querySelector("main")!;
        root.dir = dir;
        return Array.from(root.querySelectorAll("h2"), title => {
          const box = title.getBoundingClientRect();
          const close = title.parentElement!.nextElementSibling!.getBoundingClientRect();
          return dir === "rtl" ? box.left - close.right : close.left - box.right;
        });
      }, { dir, rem });
      assert.ok(gaps.length === 2 && gaps.every(gap => gap >= 0), `${dir} at ${rem}px, gaps ${gaps}`);
    }
  }
});

test("compact alert footers respect responsive columns and keep labels visible", async () => {
  for (const width of [390, 1100]) {
    await page.setViewportSize({ width, height: 900 });
    const result = await page.evaluate(() => {
      const root = document.querySelector("main")!;
      document.documentElement.style.fontSize = "32px";
      const grid = root.querySelector('[data-slot=alert-dialog-footer]')!;
      return [getComputedStyle(grid).gridTemplateColumns.split(" ").length,
        ...Array.from(grid.children, el => el.scrollWidth <= el.clientWidth && el.scrollHeight <= el.clientHeight)];
    });
    assert.deepEqual(result, [width >= 768 ? 1 : 2, true, true]);
  }
});
