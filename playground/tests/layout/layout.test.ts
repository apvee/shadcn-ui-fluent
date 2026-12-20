import assert from "node:assert/strict";
import { after, before, beforeEach, test } from "node:test";
import type { Browser, Page } from "playwright";
import { layoutFixture, withProvider } from "../fixtures/layout-fixture.ts";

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
  ["textarea", "min-h-16 text-base md:text-sm md:min-h-24", "minHeight", "", "textarea"],
  ["select-trigger", "w-fit md:w-16", "width"],
  ["badge", "px-2 pl-6", "paddingLeft"],
  ["toast-content", "p-4 px-6", "paddingRight"],
  ["accordion-trigger", "py-2.5 px-0", "paddingLeft"],
  ["table-head", "h-24 px-8", "height paddingLeft"],
  ["table-cell", "p-8", "paddingLeft paddingBottom"],
] as const;
const alertActions = [
  '<button data-slot="button" class="group/button inline-flex items-center justify-center border whitespace-nowrap h-6 px-2 text-xs"></button>',
  '<span data-slot="badge" class="group/badge inline-flex h-5 w-fit shrink-0 items-center justify-center gap-1 overflow-hidden rounded-4xl border border-transparent px-2 py-0.5 text-xs font-medium whitespace-nowrap"></span>',
];
const alerts = ["", '<svg class="size-4 row-span-2"></svg>'].flatMap(icon => alertActions.map(action => `
  <div data-slot="alert" class="group/alert relative grid w-full gap-0.5 border px-2.5 py-2 text-left text-sm has-data-[slot=alert-action]:pr-18 has-[>svg]:grid-cols-[auto_1fr] has-[>svg]:gap-x-2">
    ${icon}
    <div data-slot="alert-title" class="font-medium group-has-[>svg]/alert:col-start-2">The selected messages have been sent to everyone.</div>
    ${icon ? '<div data-slot="alert-description">Delivery is in progress.</div>' : ""}
    <div data-slot="alert-action" class="absolute top-2 right-2">${action}</div>
  </div>`)).join("");
const html = fixtures.map(([slot, classes, , attrs = "", tag = "div"]) =>
  `<${tag} data-slot="${slot}" class="${classes}" ${attrs}>OK</${tag}>`).join("") + `
  ${alerts}
  <div style="--available-width:calc(100vw - 10px);margin-inline:5px;width:max-content">
    <div data-slot="tooltip-content" class="inline-flex w-fit max-w-[min(var(--available-width),20rem)] md:max-w-lg wrap-anywhere items-center px-3 py-1.5 text-xs">${"long-description-".repeat(12)}</div>
  </div>
  <div data-slot="dialog-content" class="relative p-4 px-0">
    <div data-slot="dialog-header" class="flex flex-col px-0"><h2 data-slot="dialog-title" class="text-end text-base">Title</h2></div>
    <button data-slot="dialog-close" class="absolute top-2 right-2 size-7">×</button>
  </div>
  <div data-slot="sheet-content" class="relative">
    <div data-slot="sheet-header" class="p-4 px-0"><h2 data-slot="sheet-title" class="text-end text-base">Title</h2></div>
    <button data-slot="sheet-close" class="absolute top-3 right-3 size-7">×</button>
  </div>
  <div data-slot="alert-dialog-content" class="group/alert-dialog-content" data-size="sm" style="width:300px">
    <div data-slot="alert-dialog-footer" class="grid group-data-[size=sm]/alert-dialog-content:grid-cols-2 md:group-data-[size=sm]/alert-dialog-content:grid-cols-1">
      <button class="group/button inline-flex items-center whitespace-nowrap text-sm border h-8 px-2.5">Cancel</button>
      <button class="group/button inline-flex items-center whitespace-nowrap text-sm border h-8 px-2.5">Remove this payment method</button>
    </div>
  </div>
  <section style="display:flex;gap:8px;width:180px">
    <button data-slot="button" class="group/button shrink-0 w-32 h-8 px-2.5">OK</button>
    <button data-slot="button" class="group/button shrink-0 w-32 h-8 px-2.5">OK</button>
  </section>
  <footer data-slot="dialog-footer" class="flex" style="width:180px">
    <button data-slot="button" class="group/button inline-flex items-center shrink-0 whitespace-nowrap text-sm border h-auto min-h-8 md:h-12 px-2.5">Save changes</button>
    <button data-slot="button" class="group/button inline-flex items-center shrink-0 whitespace-nowrap text-sm border h-8 md:h-12 px-2.5">Save changes</button>
    <button data-slot="button" class="group/button inline-flex items-center shrink-0 whitespace-nowrap text-sm border h-8 px-2.5">Save a copy and return to the previous screen</button>
    <button data-slot="button" class="group/button inline-flex items-center shrink-0 whitespace-nowrap text-sm border h-7 md:h-24 px-2.5">Save a copy and return to the previous screen</button>
  </footer>
  <div data-slot="sidebar-wrapper" style="--sidebar-width:16rem">
    <div data-slot="sidebar" style="width:var(--sidebar-width)"></div>
  </div>
  <div dir="rtl">
    <div class="group/menu-item relative">
      <button data-sidebar="menu-button" class="flex w-full p-2 group-has-data-[sidebar=menu-action]/menu-item:pe-8"><span class="w-full">Settings</span></button>
      <button data-sidebar="menu-action" class="absolute end-1 w-5">+</button>
    </div>
    <div role="menuitemcheckbox" data-slot="dropdown-menu-checkbox-item" data-inset="true"
         class="relative flex items-center py-1 pe-8 ps-1.5 data-inset:ps-7" style="width:184px">
      <span class="absolute end-2 size-4"></span><span class="w-full">התראות על כל ההודעות החדשות</span>
    </div>
  </div>
  <div id="trace" class="relative">
    <div style="width:160px" class="overflow-auto">
      <a href="#" class="flex">
        <span data-slot="trace-title" class="relative min-w-0 truncate">${"LongTitle".repeat(25)}<span class="sr-only"> (opens in a new tab)</span></span>
      </a>
    </div>
  </div>
  <div id="choice" style="font-family:sans-serif">
    <span data-slot="questionnaire-choice-shortcut" class="font-[family-name:inherit]">A</span>
    <span class="font-mono">B</span>
  </div>
  <div data-slot="card"><label class="cursor-pointer has-disabled:cursor-not-allowed">Report<input type="checkbox" class="cursor-pointer disabled:cursor-not-allowed"></label></div>
  <div data-slot="toast" class="bg-popover text-popover-foreground">
    <span data-slot="toast-description" class="text-muted-foreground">Saved</span>
    <button data-slot="toast-close" class="group/button aria-expanded:bg-muted text-muted-foreground">Close</button>
  </div>
  <div data-slot="toast" style="height:40px;--toast-swipe-movement-y:5px" data-starting-style
    class="transition-transform motion-reduce:transition-none data-starting-style:[transform:translateY(150%)] data-ending-style:data-[swipe-direction=down]:[transform:translateY(calc(var(--toast-swipe-movement-y)+150%))]"></div>`;

let browser: Browser;
let page: Page;
before(async () => {
  const setup = await layoutFixture(html);
  browser = setup.browser;
  page = await browser.newPage();
  await page.setContent(`<!doctype html><style>${setup.css}</style>${withProvider("<main></main>")}`);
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

test("a relatively positioned Trace title contains its accessible suffix without horizontal scrolling", async () => {
  await page.setViewportSize({ width: 400, height: 800 });
  assert.equal(await page.getByRole("link", { name: /opens in a new tab/ }).count(), 1);
  const widths = await page.locator("#trace").evaluate(trace => {
    document.querySelector("main")!.replaceChildren(trace);
    return [document.documentElement.scrollWidth, window.innerWidth];
  });
  assert.equal(widths[0], widths[1]);
});

test("a consumer font on a questionnaire shortcut does not affect neighboring code", async () => {
  const fonts = await page.locator("#choice").evaluate(choice => {
    const family = (el: Element) => getComputedStyle(el).fontFamily;
    const [shortcut, code] = choice.children;
    const result = [family(shortcut) === family(choice), family(code) !== family(choice)];
    choice.parentElement!.className = "";
    return [...result, family(shortcut) === family(choice)];
  });
  assert.deepEqual(fonts, [true, true, true]);
});

test("a selectable Card respects consumer disabled cursors on the label and checkbox", async () => {
  const cursors = await page.locator("[data-slot=card] input").evaluate((input: HTMLInputElement) => {
    const read = () => [input.parentElement!, input].map(el => getComputedStyle(el).cursor);
    const enabled = read();
    input.disabled = true;
    return [...enabled, ...read()];
  });
  assert.deepEqual(cursors, ["pointer", "pointer", "not-allowed", "not-allowed"]);
});

test("Toast pairs the popover surface with readable description and close colors", async () => {
  const colors = await page.locator("[data-slot=toast].bg-popover").evaluate(toast => {
    const sample = document.createElement("span");
    toast.append(sample);
    const color = (token: string) => {
      sample.style.color = `var(--${token})`;
      return getComputedStyle(sample).color;
    };
    const style = getComputedStyle(toast);
    return {
      surface: style.backgroundColor === color("colorNeutralBackground1"),
      title: style.color === color("colorNeutralForeground1"),
      description: getComputedStyle(toast.children[0]).color === color("colorNeutralForeground3"),
      close: getComputedStyle(toast.children[1]).color === color("colorNeutralForeground3"),
    };
  });
  assert.deepEqual(colors, { surface: true, title: true, description: true, close: true });
});

test("Toast preserves Nova's swipe exits and a reduced-motion override", async () => {
  const toast = page.locator("[data-slot=toast].transition-transform");
  assert.deepEqual(await toast.evaluate(el => {
    const translate = () => {
      el.getAnimations().forEach(animation => animation.finish());
      return new DOMMatrix(getComputedStyle(el).transform).m42;
    };
    const starting = translate();
    el.removeAttribute("data-starting-style");
    el.setAttribute("data-ending-style", "");
    el.setAttribute("data-swipe-direction", "down");
    return [starting, translate()];
  }), [60, 65]);
  await page.emulateMedia({ reducedMotion: "reduce" });
  try {
    assert.equal(await toast.evaluate(el => {
      el.removeAttribute("data-swipe-direction");
      return getComputedStyle(el).transitionProperty;
    }), "none");
  } finally {
    await page.emulateMedia({ reducedMotion: "no-preference" });
  }
});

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
    if (width < 768) {
      // Stock medium insets and two mobile text lines. The md: replacements win above.
      assert.deepEqual(nova[9], ["input", "10px"]);
      assert.deepEqual(nova[10], ["textarea", "64px"]);
    }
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
    const [save, stock, long, responsive] = await page.evaluate(() => {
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
    assert.deepEqual(stock, save);
    assert.ok(long.lines > 1 && long.fits, JSON.stringify(long));
    assert.ok(responsive.lines > 1 && responsive.fits, JSON.stringify(responsive));
    if (width >= 768) assert.equal(responsive.height, 96);
  }
});

test("translated alert actions stay clear of text and icons in both directions", async () => {
  for (const width of [260, 320, 390]) {
    await page.setViewportSize({ width, height: 900 });
    for (const dir of ["ltr", "rtl"]) {
      for (const label of ["Sent", "Annulla invio", "Cancel delivery to the entire mailing list", "Zustellungsbenachrichtigung"]) {
        const results = await page.evaluate(({ dir, label }) => {
          document.querySelector("main")!.dir = dir;
          return Array.from(document.querySelectorAll("[data-slot=alert]"), alert => {
            const control = alert.querySelector("[data-slot=alert-action] > *")!;
            control.textContent = label;
            const box = control.getBoundingClientRect();
            const text = document.createRange();
            text.selectNodeContents(control);
            const bounds = text.getBoundingClientRect();
            const container = alert.getBoundingClientRect();
            const clear = Array.from(alert.querySelectorAll("svg, [data-slot=alert-title], [data-slot=alert-description]")).every(el => {
              const rect = el.getBoundingClientRect();
              return rect.bottom <= box.top || rect.top >= box.bottom ||
                (dir === "rtl" ? rect.left >= box.right : rect.right <= box.left);
            });
            // The one-line badge may grow beyond h-5 to fit line-height, padding and borders.
            if (label === "Sent" && control.matches("[data-slot=badge]")) {
              const style = getComputedStyle(control);
              const line = parseFloat(style.lineHeight) + parseFloat(style.paddingBlockStart) +
                parseFloat(style.paddingBlockEnd) + parseFloat(style.borderBlockStartWidth) + parseFloat(style.borderBlockEndWidth);
              if (box.height < 20 || box.height > Math.max(20, line)) return false;
            }
            return clear && box.left >= container.left && box.right <= container.right &&
              box.top >= container.top && box.bottom <= container.bottom &&
              bounds.left >= box.left && bounds.right <= box.right && bounds.top >= box.top && bounds.bottom <= box.bottom &&
              alert.scrollWidth <= alert.clientWidth;
          });
        }, { dir, label });
        assert.deepEqual(results, [true, true, true, true], `${label} at ${width}px, ${dir}`);
      }
    }
  }
});

test("consumer tooltips can cap long text at the available width and replace the maximum", async () => {
  for (const width of [260, 320, 390, 800]) {
    await page.setViewportSize({ width, height: 900 });
    const size = await page.locator("[data-slot=tooltip-content]").evaluate(el => {
      const box = el.getBoundingClientRect();
      return { width: Math.round(box.width), fits: box.left >= 5 && box.right <= innerWidth - 5 && el.scrollWidth <= el.clientWidth };
    });
    assert.deepEqual(size, { width: width >= 768 ? 512 : Math.min(width - 10, 320), fits: true });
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

test("logical insets keep RTL menu indicators and sidebar actions clear of labels", async () => {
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
    const padding = await page.locator("[data-sidebar=menu-button]").evaluate(el => {
      const s = getComputedStyle(el);
      return [s.paddingInlineStart, s.paddingInlineEnd];
    });
    assert.deepEqual(padding, [rem / 2 + "px", 2 * rem + "px"]);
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
          const text = document.createRange();
          text.selectNodeContents(title);
          const box = text.getBoundingClientRect();
          const close = title.parentElement!.nextElementSibling!.getBoundingClientRect();
          return dir === "rtl" ? box.left - close.right : close.left - box.right;
        });
      }, { dir, rem });
      // Firefox rounds Range endpoints independently of the button box.
      assert.ok(gaps.length === 2 && gaps.every(gap => gap >= -0.001), `${dir} at ${rem}px, gaps ${gaps}`);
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
