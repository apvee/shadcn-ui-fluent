import assert from "node:assert/strict";
import { readFile, readdir } from "node:fs/promises";
import { createRequire } from "node:module";
import { join } from "node:path";
import { after, before, test } from "node:test";
import { build, playwright } from "./consumer-build.mjs";
import { workspace } from "./consumer-install.mjs";

const playground = join(workspace, "playground");
const require = createRequire(join(playground, "package.json"));
const tailwind = require("@tailwindcss/vite").default;
const streamdown = join(playground, "node_modules/streamdown");
const markdown = [
  "# Release notes", "Available today.", "- Editor\n- Preview", "> Review the changes.",
  "| Package | State |\n| --- | --- |\n| UI | Ready |", "```js\nconst ready = true\n```",
].join("\n\n");

// Independent of the generator. Asymmetric axes expose transposition and rounding.
const levels = [
  [0.5, "2xs", "XXS"], [1, "xs", "XS"], [1.5, "sm-nudge", "SNudge"], [2, "sm", "S"],
  [2.5, "md-nudge", "MNudge"], [3, "md", "M"], [4, "lg", "L"], [5, "xl", "XL"],
  [6, "2xl", "XXL"], [8, "3xl", "XXXL"],
];
const scopes = { nova: [4, 4], a: [5, 3], b: [3, 5], standard: [4, 4] };

function tokens(x, y) {
  const values = {};
  for (const [step, , suffix] of levels) {
    values["spacingHorizontal" + suffix] = step * x + "px";
    values["spacingVertical" + suffix] = step * y + "px";
  }
  return values;
}

const source = `
  import { createRoot } from "react-dom/client";
  import { Streamdown } from "streamdown";
  import { FluentSectionProvider } from "@apvee/shadcn-ui-fluent";
  import { webDarkTheme, webLightTheme } from "@fluentui/react-components";
  import { Button } from "./components/ui/button";

  function External({ id }) {
    return <article id={id}>
      <Streamdown mode="static">{${JSON.stringify(markdown)}}</Streamdown>
      <aside className="flex gap-2 p-3"><Button>Review</Button></aside>
      <div className="grid p-2 gap-3"><div>Editor</div><div>Preview</div></div>
      <span className="before:mr-4 after:ml-1">Status</span>
    </article>;
  }

  createRoot(document.getElementById("root")).render(<>
    <External id="nova" />
    <FluentSectionProvider theme={{ ...webLightTheme, ...${JSON.stringify(tokens(...scopes.a))} }} idPrefix="a-">
      <External id="a" />
    </FluentSectionProvider>
    <FluentSectionProvider theme={{ ...webDarkTheme, ...${JSON.stringify(tokens(...scopes.b))} }} idPrefix="b-" dir="rtl">
      <External id="b" />
    </FluentSectionProvider>
    <FluentSectionProvider theme={webLightTheme} idPrefix="standard-"><div id="standard" /></FluentSectionProvider>
    <FluentSectionProvider theme={{ ...webLightTheme, spacingHorizontalM: "0px", spacingVerticalM: "6.5px" }} idPrefix="zero-">
      <div id="zero" />
    </FluentSectionProvider>
  </>);
`;

async function bundle() {
  const input = join(playground, "src/spacing-fixture.tsx");
  const style = join(playground, "src/spacing-fixture.css");
  const nova = await readFile(join(playground, "src/index.css"), "utf8");
  const classes = cases("a", 16, false).map(([name]) => name);
  const css = `
    @import "tailwindcss" source(none);
    @import "@apvee/shadcn-ui-fluent/tailwind.css";
    @source "../node_modules/streamdown/dist";
    @source "./components/ui/button.tsx";
    @source inline("flex gap-2 p-3 grid p-2 gap-3 mb-2 before:mr-4 after:ml-1 ${classes.join(" ")}");
    @theme {
      --spacing-wide: 10px 20px;
      --spacing-panel: 1px 2px 3px 4px;
      --spacing-large: 101px;
      --spacing-9: 43px;
      --spacing-card: 9px;
      --padding-card: 3px;
      --margin-card: 5px;
      --gap-card: 7px;
      --space-card: 11px;
    }
    @theme inline { --spacing-alias: var(--custom-space); }
    .applied { @apply p-3 -mx-2 gap-1 space-y-3; }
    @custom-variant dark (&:is(.dark *));
    ${nova.slice(nova.indexOf(":root {"))}
  `;
  const options = {
    root: playground, configFile: false, publicDir: false, logLevel: "error",
    plugins: [{
      name: "spacing-fixture",
      resolveId: id => id === input || id === style ? id : null,
      load: id => id === input ? source : id === style ? css : null,
    }, tailwind()],
  };
  const script = await build({ ...options, build: {
    write: false, rolldownOptions: { input, output: { format: "iife", codeSplitting: false } },
  } });
  const sheet = await build({ ...options, build: { write: false, rolldownOptions: { input: style } } });
  return {
    js: script.output.find(chunk => chunk.isEntry).code,
    css: sheet.output.find(chunk => chunk.fileName.endsWith(".css")).source,
  };
}

let browser, page;
const errors = [];
before(async () => {
  const { js, css } = await bundle();
  browser = await playwright.chromium.launch();
  page = await browser.newPage({ reducedMotion: "reduce" });
  page.on("pageerror", e => errors.push(e.message));
  await page.setContent('<!doctype html><div id="root"></div>');
  const stylesheet = await page.addStyleTag({ content: css });
  await stylesheet.evaluate(node => node.id = "fixture");
  await page.addScriptTag({ content: js });
  await page.locator("#b table").waitFor({ state: "attached", timeout: 5000 });
});
after(async () => {
  await browser?.close();
  assert.deepEqual(errors, []);
});

test("Streamdown 2.8.2 ships the reviewed spacing classes", async () => {
  assert.equal(JSON.parse(await readFile(join(streamdown, "package.json"), "utf8")).version, "2.8.2");
  const classes = new Set();
  for (const file of await readdir(join(streamdown, "dist"))) {
    if (!file.endsWith(".js")) continue;
    const text = await readFile(join(streamdown, "dist", file), "utf8");
    // Match variant suffixes too, without mistaking top-0 and bottom-2 for spacing.
    const spacing = /(?<![\w-])-?(?:[mp](?:[xytblrse]|b[se])?|space-[xy]|gap(?:-[xy])?)-(?:\d+(?:\.\d+)?|auto|reverse|px)\b/g;
    for (const [name] of text.matchAll(spacing)) classes.add(name);
  }
  assert.deepEqual([...classes].sort(), [
    "gap-1", "gap-2", "gap-4", "mb-0", "mb-2", "ml-1", "mr-4", "ms-1", "mt-0", "mt-1", "mt-2",
    "mt-6", "mx-4", "my-4", "my-6", "p-1", "p-1.5", "p-2", "p-3", "p-4", "p-6", "ps-4", "ps-6",
    "pt-0", "px-1.5", "px-3", "px-4", "py-0.5", "py-1", "py-2", "space-x-2", "space-y-4",
  ]);
});

test("pseudo-element margins on external markup inherit each section's horizontal spacing", async () => {
  for (const id of ["nova", "a", "b"]) {
    const [x] = scopes[id];
    const margins = await page.locator(`#${id} > span`).evaluate(node => [
      getComputedStyle(node, "::before").marginRight, getComputedStyle(node, "::after").marginLeft,
    ]);
    assert.deepEqual(margins, [4 * x + "px", x + "px"], id);
  }
});

test("Streamdown, original shadcn Button and utility-only markup inherit each section's spacing", async () => {
  const actual = await page.evaluate(() => {
    const results = {};
    for (const id of ["nova", "a", "b"]) {
      const root = document.getElementById(id);
      const style = selector => getComputedStyle(root.querySelector(selector));
      const table = style('[data-streamdown="table-wrapper"]');
      const button = style("aside [data-slot=button]");
      const grid = style(".grid");
      const content = root.querySelector(".space-y-4");
      results[id] = {
        heading: content.querySelector("h1").textContent,
        code: content.querySelector("pre code").textContent.trim(),
        buttons: !!content.querySelector("button"),
        markdown: [table.paddingLeft, table.paddingTop, table.columnGap, table.rowGap,
          style("blockquote").paddingInlineStart, style("li").paddingTop, style(".space-y-4 > p").marginBottom],
        shadcn: [style("aside").paddingLeft, style("aside").paddingTop, button.paddingLeft, button.columnGap],
        utilities: [grid.paddingLeft, grid.paddingTop, grid.columnGap, grid.rowGap],
      };
    }
    return results;
  });
  const expected = {};
  for (const id of ["nova", "a", "b"]) {
    const [x, y] = scopes[id];
    const px = (...values) => values.map(value => value + "px");
    expected[id] = {
      heading: "Release notes", code: "const ready = true", buttons: true,
      markdown: px(2 * x, 2 * y, 2 * x, 2 * y, 4 * x, y, 4 * y),
      shadcn: px(3 * x, 3 * y, 2.5 * x, 1.5 * x),
      utilities: px(2 * x, 2 * y, 3 * x, 3 * y),
    };
  }
  assert.deepEqual(actual, expected);
});

// A row specifies the utility list and the computed properties on the element,
// the first child, the first nested child and the middle child with mb-2.
function cases(id, font, md, { fallback = false, custom = false } = {}) {
  const scale = font / 16;
  const unit = custom ? 6 : 4 * scale;
  const rtl = id === "b";
  const native = fallback || id === "nova";
  const pad = (x, y) => ({ paddingLeft: x, paddingRight: x, paddingTop: y, paddingBottom: y });
  const margin = (x, y) => ({ marginLeft: x, marginRight: x, marginTop: y, marginBottom: y });
  const gaps = (x, y) => ({ columnGap: x, rowGap: y });
  const space = (end = 0, bottom = 0, start = 0, top = 0) => ({
    marginInlineEnd: end, marginBlockEnd: bottom, marginInlineStart: start, marginBlockStart: top,
  });
  const rows = [];
  function step(n, dx, dy) {
    rows.push(
      [`p-${n} m-${n} gap-${n} space-x-${n} space-y-${n}`,
        { ...pad(dx, dy), ...margin(dx, dy), ...gaps(dx, dy) }, space(dx, dy)],
      [`-m-${n} -space-x-${n} -space-y-${n}`, margin(-dx, -dy), space(-dx, -dy)],
    );
  }
  if (id === "zero") {
    step(3, native ? 3 * unit : 0, native ? 3 * unit : 6.5 * scale);
    return rows;
  }
  const [horizontal, vertical] = scopes[id];
  const x = native ? unit : horizontal * scale;
  const y = native ? unit : vertical * scale;
  // Explicit semantic references retain the original absolute Fluent lengths.
  const [sx, sy] = id === "nova" ? [4 * scale, 4 * scale] : [horizontal, vertical];
  for (const [n, name] of levels) {
    step(n, n * x, n * y);
    rows.push([`px-(--space-x-${name}) py-(--space-y-${name})`, pad(n * sx, n * sy)]);
  }
  for (const n of [0, 3.5, 7, 10, 12, 14, 16, 18]) step(n, n * unit, n * unit);
  step(9, 43, 43);
  step("large", 101, 101);
  step("alias", 57, 57);
  for (const [prefix, property, sign] of [["p", "padding", 1], ["m", "margin", 1], ["-m", "margin", -1]]) {
    const sides = {
      x: ["Left", "Right"], y: ["Top", "Bottom"], t: ["Top"], b: ["Bottom"], l: ["Left"], r: ["Right"],
      s: [rtl ? "Right" : "Left"], e: [rtl ? "Left" : "Right"], bs: ["Top"], be: ["Bottom"],
    };
    for (const [suffix, selected] of Object.entries(sides)) {
      const expected = {};
      for (const side of ["Left", "Right", "Top", "Bottom"]) {
        const axis = side === "Left" || side === "Right" ? x : y;
        expected[property + side] = selected.includes(side) ? sign * 3 * axis : 0;
      }
      rows.push([prefix + suffix + "-3", expected]);
    }
  }

  rows.push(
    ["p-card m-card gap-card space-x-card space-y-card",
      { ...pad(3, 3), ...margin(5, 5), ...gaps(7, 7) }, space(11, 11)],
    ["px-card -my-card gap-x-card w-card", {
      ...pad(3, 0), ...margin(0, -5), ...gaps(7, "normal"), width: 9,
    }],
    ["p-wide m-wide gap-wide", { ...pad(20, 10), ...margin(20, 10), ...gaps(20, 10) }],
    ["p-panel m-panel", {
      paddingTop: 1, paddingRight: 2, paddingBottom: 3, paddingLeft: 4,
      marginTop: 1, marginRight: 2, marginBottom: 3, marginLeft: 4,
    }],
    ["p-3 px-2 pt-1", { ...pad(2 * x, 3 * y), paddingTop: y }],
    ["-m-3 mx-2 mb-1", { ...margin(2 * x, -3 * y), marginBottom: y }],
    ["gap-4 gap-y-1", gaps(4 * x, y)], ["gap-4 gap-x-1", gaps(x, 4 * y)],
    ["p-3 md:p-0 gap-3 md:gap-0", { ...pad(md ? 0 : 3 * x, md ? 0 : 3 * y), ...gaps(md ? 0 : 3 * x, md ? 0 : 3 * y) }],
    ["p-3 md:p-[13px] gap-3 md:gap-[7px]", { ...pad(md ? 13 : 3 * x, md ? 13 : 3 * y), ...gaps(md ? 7 : 3 * x, md ? 7 : 3 * y) }],
    ["p-3 md:p-7", pad(md ? 7 * unit : 3 * x, md ? 7 * unit : 3 * y)],
    ["p-3 data-open:px-2 rtl:py-1", pad(2 * x, rtl ? y : 3 * y)],
    ["px-px m-px", { ...pad(1, 0), ...margin(1, 1) }],
    ["p-[calc(var(--spacing)*3)] m-[17px]", { ...pad(3 * unit, 3 * unit), ...margin(17, 17) }],
    ["px-[1rem] py-[calc(1rem+2px)]", pad(font, font + 2)],
    ["text-[10px] px-[1em] py-(--custom-space)", pad(10, 57)],
    ["m-3 md:m-auto", md ? margin("auto", "auto") : margin(3 * x, 3 * y)],
    ["m-3 mx-auto", margin("auto", 3 * y)], ["m-3 my-auto", margin(3 * x, "auto")],
    ["applied", { ...pad(3 * x, 3 * y), ...margin(-2 * x, 0), ...gaps(x, y) }, space(0, 3 * y)],
    ["space-y-4 md:space-y-0 md:space-x-3", {}, md ? space(3 * x) : space(0, 4 * y)],
    ["space-x-3 space-y-3", {}, space(3 * x, 3 * y)],
    ["-space-x-2 space-x-reverse", {}, space(0, 0, -2 * x)],
    ["space-y-3 md:space-y-[5px]", {}, space(0, md ? 5 : 3 * y)],
    ["space-x-3 md:space-x-7", {}, space(md ? 7 * unit : 3 * x)],
    ["space-y-4", {}, space(0, 4 * y), null, { marginBottom: 2 * y }],
    ["space-y-3 md:space-y-reverse", {}, md ? space(0, 0, 0, 3 * y) : space(0, 3 * y)],
    ["space-x-3 space-x-reverse md:space-x-7", {}, md ? space(7 * unit) : space(0, 0, 3 * x)],
    ["space-x-3 space-y-3 space-x-reverse", {}, space(0, 3 * y, 3 * x), space(3 * x, 0, 0, 3 * y)],
    ["space-x-3 space-y-3 space-y-reverse", {}, space(3 * x, 0, 0, 3 * y), space(0, 3 * y, 3 * x)],
    ["space-y-3! md:space-y-0", {}, space(0, 3 * y)],
    ["space-y-3 md:space-y-2! md:space-y-reverse", {}, space(0, md ? 2 * y : 3 * y)],
    ["space-y-3 @md:space-y-2", {}, space(0, md ? 2 * y : 3 * y)],
    ["space-y-3 rtl:space-y-2", {}, space(0, rtl ? 2 * y : 3 * y)],
    ["[&.test]:space-y-3", {}, space(0, 3 * y)],
    ["space-x-3 md:space-x-px md:space-x-reverse", {}, md ? space(0, 0, 1) : space(3 * x)],
    ["space-x-3 md:space-x-(--custom-space)", {}, space(md ? 57 : 3 * x)],
    ["space-y-3 md:-space-y-[5px]", {}, space(0, md ? -5 : 3 * y)],
    ["space-x-3 md:space-x-large", {}, space(md ? 101 : 3 * x)],
    ["space-x-3 md:-space-x-9", {}, space(md ? -43 : 3 * x)],
    ["space-y-3 md:space-y-alias", {}, space(0, md ? 57 : 3 * y)],
    ["space-y-3 md:space-y-[calc(var(--spacing)*3)]", {}, space(0, md ? 3 * unit : 3 * y)],
    ["space-y-3 md:-space-y-7", {}, space(0, md ? -7 * unit : 3 * y)],
    ["w-3 h-3 leading-3", { width: 3 * unit, height: 3 * unit, lineHeight: 3 * unit }],
    ["size-3", { width: 3 * unit, height: 3 * unit }],
    ["min-w-3 min-h-3 max-w-4 max-h-4", { minWidth: 3 * unit, minHeight: 3 * unit, maxWidth: 4 * unit, maxHeight: 4 * unit }],
    ["top-3 right-3 bottom-3 left-3", { top: 3 * unit, right: 3 * unit, bottom: 3 * unit, left: 3 * unit }],
    ["inset-3", { top: 3 * unit, right: 3 * unit, bottom: 3 * unit, left: 3 * unit }],
    ["translate-x-3 -translate-y-3", { translate: 3 * unit + "px -" + 3 * unit + "px" }],
    ["max-w-md scroll-m-3 scroll-p-3", { maxWidth: 28 * font, scrollMarginLeft: 3 * unit, scrollPaddingTop: 3 * unit }],
  );
  return rows;
}

function inspect({ fixtures, font, md, custom }) {
  const failures = [];
  document.documentElement.style.fontSize = font + "px";
  for (const [id, rows] of Object.entries(fixtures)) {
    const host = document.getElementById(id).appendChild(document.createElement("section"));
    // Container query lengths use the configured root size, unlike viewport breakpoints.
    host.style.cssText = "container-type:inline-size;--custom-space:57px;width:" + (md ? 29 : 27) + "rem";
    if (custom) host.style.setProperty("--spacing", "6px");
    const samples = rows.map(([classes, , child, nested]) => {
      const node = host.appendChild(document.createElement("div"));
      node.className = "test " + classes;
      node.dataset.open = "";
      if (child) node.innerHTML = '<div></div><div class="mb-2"></div><div></div>';
      if (nested) {
        const inner = node.firstElementChild;
        inner.className = "space-x-3 space-y-3 " + (classes.includes("x-reverse") ? "space-y-reverse" : "space-x-reverse");
        inner.innerHTML = "<div></div><div></div>";
      }
      return node;
    });
    rows.forEach(([classes, expected, child, nested, explicit], index) => {
      const node = samples[index];
      function check(element, values, target) {
        const style = getComputedStyle(element);
        for (const [property, value] of Object.entries(values)) {
          const actual = value === "auto"
            ? element.computedStyleMap().get(property.replace(/[A-Z]/g, c => "-" + c.toLowerCase())).toString()
            : style[property];
          const wanted = typeof value === "number" ? value + "px" : value;
          if (actual !== wanted) failures.push({ id, classes, target, property, actual, wanted });
        }
      }
      check(node, expected, "element");
      if (child) {
        check(node.firstElementChild, child, "first");
        check(node.lastElementChild, { margin: "0px" }, "last");
        if (explicit) check(node.children[1], explicit, "explicit");
      }
      if (nested) check(node.firstElementChild.firstElementChild, nested, "nested");
    });
    host.remove();
  }
  document.documentElement.style.removeProperty("font-size");
  return failures;
}

async function verify(font, md, options = {}) {
  const ids = [...Object.keys(scopes), "zero"];
  const fixtures = Object.fromEntries(ids.map(id => [id, cases(id, font, md, options)]));
  await page.setViewportSize({ width: md ? 768 : 767, height: 844 });
  const failures = await page.evaluate(inspect, { fixtures, font, md, custom: options.custom });
  assert.equal(failures.length, 0, JSON.stringify(failures.slice(0, 8)));
}

for (const font of [16, 20, 32]) {
  for (const md of [false, true]) {
    test(`directional and structural utilities at ${font}px root and ${md ? 768 : 767}px viewport`, () => verify(font, md));
  }
}
test("a consumer-defined spacing scale survives outside Fluent and on structural utilities", () =>
  verify(16, true, { custom: true }));

test("Tailwind remains in control when typed arithmetic is unsupported", async () => {
  // Simulate a failed feature query in the same production stylesheet.
  const sheet = page.locator("#fixture");
  const original = await sheet.textContent();
  const fallback = original.replace(/@supports\s*\(scale:\s*calc\(1px\s*\/\s*1px\)\)/g,
    "@supports (width: unsupported)");
  assert.ok(original !== fallback, "Missing typed arithmetic feature query");
  try {
    await sheet.evaluate((node, css) => node.textContent = css, fallback);
    await verify(20, true, { fallback: true, custom: true });
  } finally {
    await sheet.evaluate((node, css) => node.textContent = css, original);
  }
});
