import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import type { Browser, Page } from "playwright";
import { layoutFixture, withProvider } from "./layout-fixture.ts";

// Keep Nova's physical utilities and parent variants in the compiled fixture.
function addon(edge: "start" | "end", child: string) {
  const classes = edge === "start"
    ? "pl-2 has-[>button]:ml-[-0.3rem] has-[>kbd]:ml-[-0.15rem]"
    : "pr-2 has-[>button]:mr-[-0.3rem] has-[>kbd]:mr-[-0.15rem]";
  return `<div data-slot="input-group-addon" data-align="inline-${edge}" class="flex ${classes}">${child}</div>`;
}

function group(start: string, end: string) {
  return `<div data-slot="input-group" class="flex h-8 rounded-lg border has-[>[data-align=inline-start]]:[&>input]:pl-1.5 has-[>[data-align=inline-end]]:[&>input]:pr-1.5">
    ${start && addon("start", start)}
    <input data-slot="input-group-control" class="px-2.5">
    ${end && addon("end", end)}
  </div>`;
}

const button = '<button data-slot="input-group-button" aria-haspopup="listbox" class="size-6"><svg class="pointer-events-none size-4"></svg></button>';
const key = "<kbd>K</kbd>";
const groups = group(button, "") + group("", button) + group(key, key) + group("<svg></svg>", "");
const choices = `
  <span data-slot="checkbox" class="flex size-4 rounded-[4px]" aria-checked="mixed">
    <span data-slot="checkbox-indicator"></span>
  </span>
  <span data-slot="questionnaire-choice" data-type="checkbox">
    <span data-slot="questionnaire-choice-indicator" class="rounded-[4px]"></span>
  </span>
  <span data-slot="checkbox" class="rounded-[4px] md:rounded-none"></span>`;
const html = `<main class="fluent">
  <section>${groups}</section>
  <div id="custom" data-slot="input-group-addon" data-align="inline-start"
    class="pl-2 pr-4 md:pr-6 mr-2 has-[>button]:ml-[-0.3rem]">${button}</div>
  <article data-token-boundary style="--spacingHorizontalSNudge:7px;--spacingHorizontalS:11px;--spacingVerticalS:5px">
    ${groups}${choices}
  </article>
</main><aside>${choices}</aside>`;

let browser: Browser;
let page: Page;
before(async () => {
  const setup = await layoutFixture(html);
  browser = setup.browser;
  page = await browser.newPage();
  await page.setContent(`<!doctype html><style>${setup.css}</style>${withProvider(html)}`);
});
after(async () => { await browser?.close(); });

test("inline add-ons mirror both edges without extra space between the icon and the input", async () => {
  for (const dir of ["rtl", "ltr"]) {
    const edges = await page.locator("section").evaluate((root, dir) => {
      root.setAttribute("dir", dir);
      return Array.from(root.querySelectorAll("[data-align]"), node => {
        const s = getComputedStyle(node);
        return [s.paddingInlineStart, s.paddingInlineEnd, s.marginInlineStart, s.marginInlineEnd];
      });
    }, dir);
    assert.deepEqual(edges, [
      ["8px", "0px", "-4px", "0px"], ["0px", "8px", "0px", "-4px"],
      ["8px", "0px", "-2px", "0px"], ["0px", "8px", "0px", "-2px"],
      ["8px", "0px", "0px", "0px"],
    ], dir);
  }
});

test("one or two inline add-ons reduce the corresponding text insets using local spacing", async () => {
  for (const dir of ["ltr", "rtl"]) {
    const insets = await page.locator("article").evaluate((root, dir) => {
      root.setAttribute("dir", dir);
      return Array.from(root.querySelectorAll("input"), input => {
        const s = getComputedStyle(input);
        return [s.paddingInlineStart, s.paddingInlineEnd];
      });
    }, dir);
    assert.deepEqual(insets, [["7px", "12px"], ["12px", "7px"], ["7px", "7px"], ["7px", "12px"]], dir);
  }
});

test("checkboxes use the small corner, keep responsive replacements and leave Nova alone", async () => {
  const radii = (scope: string) => page.locator(`${scope} :is([data-slot=checkbox], [data-slot=questionnaire-choice-indicator])`).evaluateAll(nodes =>
    nodes.map(node => getComputedStyle(node).borderRadius));
  assert.deepEqual(await radii("article"), ["2px", "2px", "0px"]);
  assert.deepEqual(await radii("aside"), ["4px", "4px", "0px"]);
});

test("a mixed checkbox stays square when horizontal and vertical spacing differ", async () => {
  const size = await page.locator("article [data-slot=checkbox-indicator]").evaluate(node =>
    [node.clientWidth, node.clientHeight]);
  assert.deepEqual(size, [8, 8]);
});

test("an add-on leaves the consumer's opposite edge untouched", async () => {
  for (const width of [640, 1024]) {
    await page.setViewportSize({ width, height: 640 });
    assert.deepEqual(await page.locator("#custom").evaluate(el => {
      const s = getComputedStyle(el);
      return [s.paddingRight, s.marginRight];
    }), [width < 768 ? "16px" : "24px", "8px"]);
  }
});
