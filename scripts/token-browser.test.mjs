import assert from "node:assert/strict";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { join } from "node:path";
import { test } from "node:test";
import { build, playwright } from "./consumer-build.mjs";
import { workspace } from "./consumer-install.mjs";
import { roles } from "./consumer-utilities.mjs";

const playground = join(workspace, "playground");
const require = createRequire(join(playground, "package.json"));
const tailwind = require("@tailwindcss/vite").default;
const defaults = await readFile(require.resolve("tailwindcss/theme.css"), "utf8");
const { inline } = JSON.parse(await readFile(new URL("./fixtures/fluent-contract.json", import.meta.url), "utf8"));

// Independent public contract. Never derive the expected native values from the generator.
const aliases = {};
for (const [token, names] of Object.entries({
  colorSubtleBackgroundHover: "accent sidebar-accent",
  colorNeutralForeground1: "foreground accent-foreground card-foreground popover-foreground secondary-foreground sidebar-foreground sidebar-accent-foreground",
  colorNeutralBackground1: "background card popover",
  colorNeutralBackground2: "secondary sidebar",
  colorNeutralBackground3: "muted",
  colorNeutralForeground3: "muted-foreground",
  colorNeutralStroke1: "border",
  colorNeutralStroke2: "sidebar-border",
  colorNeutralStrokeAccessible: "input",
  colorBrandBackground: "primary sidebar-primary chart-1",
  colorNeutralForegroundOnBrand: "primary-foreground sidebar-primary-foreground destructive-foreground",
  colorCompoundBrandStroke: "ring sidebar-ring",
  colorStatusDangerBackground3: "destructive",
  colorPaletteGreenBackground3: "chart-2",
  colorPaletteBerryBackground3: "chart-3",
  colorPaletteMarigoldBackground3: "chart-4",
  colorPaletteRedBackground3: "chart-5",
})) {
  for (const name of names.split(" ")) aliases["color-" + name] = ["bg-" + name, "backgroundColor", token];
}
for (const [size, suffix] of Object.entries({
  xs: "Small", sm: "Medium", md: "Large", lg: "XLarge", xl: "2XLarge", "2xl": "3XLarge", "3xl": "4XLarge", "4xl": "5XLarge",
})) aliases["radius-" + size] = ["rounded-" + size, "borderRadius", "borderRadius" + suffix];
for (const [size, level] of Object.entries({ "2xs": 2, xs: 2, sm: 4, md: 8, lg: 16, xl: 28, "2xl": 64 })) {
  aliases["shadow-" + size] = ["shadow-" + size, "boxShadow", "shadow" + level];
}
for (const [size, blur] of Object.entries({ "2xs": 0, xs: 2, sm: 4 })) {
  aliases["inset-shadow-" + size] = ["inset-shadow-" + size, "boxShadow", "colorNeutralShadowKey", blur];
}
for (const font of ["sans", "heading", "mono"]) {
  aliases["font-" + font] = ["font-" + font, "fontFamily", font === "mono" ? "fontFamilyMonospace" : "fontFamilyBase"];
}

const anchors = {
  red: "RedBackground3", orange: "DarkOrangeBackground3", amber: "MarigoldBackground3",
  yellow: "YellowBackground3", lime: "LightGreenBackground3", green: "GreenBackground3",
  emerald: "ForestBorderActive", teal: "TealBorderActive", cyan: "LightTealBorderActive",
  sky: "CornflowerBorderActive", blue: "BlueBorderActive", indigo: "RoyalBlueBorderActive",
  violet: "GrapeBorderActive", purple: "PurpleBorderActive", fuchsia: "MagentaBorderActive",
  pink: "PinkBorderActive", rose: "CranberryBorderActive", slate: "SteelBorderActive",
  gray: "PlatinumBorderActive", zinc: "AnchorBorderActive", stone: "MinkBorderActive",
  mauve: "LavenderBorderActive", olive: "DarkGreenBorderActive", mist: "SeafoamBorderActive",
  taupe: "BeigeBorderActive", neutral: "colorNeutralBackgroundStatic",
};
const tint = { 50: 95, 100: 90, 200: 76, 300: 55, 400: 28, 500: 0, 600: 13, 700: 28, 800: 45, 900: 62, 950: 78 };
const shades = [...defaults.matchAll(/--color-([\w-]+)-(\d+):\s*([^;]+);/g)]
  .map(([, family, level, nova]) => ({
    name: family + "-" + level, family, level: Number(level), nova,
    anchor: family === "neutral" ? anchors.neutral : "colorPalette" + anchors[family],
  }));
const sizes = {
  xs: "Base200", sm: "Base300", base: "Base400", lg: "Base500", xl: "Base600",
  "2xl": "Hero700", "3xl": "Hero800", "4xl": "Hero900", "5xl": "Hero1000",
  "6xl": 1.25, "7xl": 1.5, "8xl": 2, "9xl": 2.5,
};
const candidates = [
  ...Object.values(aliases).map(([utility]) => utility),
  ...shades.flatMap(({ name }) => ["bg-" + name, "text-" + name + "/50"]),
  ...Object.keys(roles).map(name => "fluent-type-" + name),
  ...Object.keys(sizes).map(name => "text-" + name),
  "bg-black bg-white dark:bg-black text-white text-black bg-white/50 bg-black/50",
  "font-serif tracking-wide leading-normal leading-[27px] [font-feature-settings:'tnum']",
];

// Compile a real consumer, including direct references that Tailwind would otherwise prune.
async function bundle() {
  const input = join(playground, "src/token-fixture.tsx");
  const style = join(playground, "src/token-fixture.css");
  const nova = await readFile(join(playground, "src/index.css"), "utf8");
  const css = `
    @import "tailwindcss" source(none);
    @import "@apvee/shadcn-ui-fluent/tailwind.css";
    @source inline("${candidates.join(" ")}");
    @custom-variant dark (&:is(.dark *));
    ${nova.slice(nova.indexOf(":root {"))}
    .external {
      ${Object.keys(aliases).map(name => `--read-${name}: var(--${name});`).join("\n")}
    }
  `;
  const source = `
    import "./token-fixture.css";
    import { createRoot } from "react-dom/client";
    import { FluentDocumentProvider, FluentSectionProvider } from "@apvee/shadcn-ui-fluent";
    import { FluentProvider } from "@fluentui/react-components";
    import { galleryThemes } from "./providerThemes";
    const themes = window.themes = {};
    for (const [brand, modes] of Object.entries(galleryThemes)) {
      for (const [mode, theme] of Object.entries(modes)) themes[brand + "-" + mode] = theme;
    }
    themes.custom = {
      ...themes["web-light"], colorNeutralBackground1: "#f5efff", colorNeutralForeground1: "#2e1d44",
      colorNeutralBackgroundStatic: "#37415b", colorNeutralForeground1Static: "#322855",
      colorNeutralForegroundStaticInverted: "#fbf4ef", colorBrandBackground: "#74375b",
      colorPaletteBlueBorderActive: "#2e5493", colorNeutralShadowKey: "rgba(120,12,99,.4)",
      shadow4: "0 2px 6px rgba(30,40,180,.7)", fontFamilyBase: "Verdana, sans-serif",
      fontFamilyMonospace: "Monaco, monospace", strokeWidthThin: "2px",
    };
    const root = createRoot(document.querySelector("#root"));
    if (window.fullPage) {
      root.render(<FluentDocumentProvider theme={themes["web-dark"]}><div id="document" /></FluentDocumentProvider>);
    } else {
      root.render(Object.entries(themes).map(([name, theme]) => (
        <FluentSectionProvider key={name} idPrefix={name + "-"} theme={theme}>
          <div id={name} />
          {name === "web-light" && <FluentProvider className="dark" theme={themes["teams-dark"]}><div id="nested-dark" /></FluentProvider>}
          {name === "web-dark" && <FluentProvider theme={themes.custom}><div id="nested-light" /></FluentProvider>}
        </FluentSectionProvider>
      )));
    }
  `;
  const result = await build({
    root: playground, configFile: false, publicDir: false, logLevel: "error",
    plugins: [{
      name: "token-fixture",
      resolveId(id) {
        if (id === input || id === style) return id;
        if (id === "./token-fixture.css") return style;
      },
      load: id => id === input ? source : id === style ? css : null,
    }, tailwind()],
    build: { write: false, rolldownOptions: { input, output: { format: "iife" } } },
  });
  return result.output.find(chunk => chunk.isEntry).code;
}

function inspect({ aliases, inline, shades, tint, sizes, roles }) {
  const failures = [];
  const contrast = [];
  const canvas = document.createElement("canvas").getContext("2d", { willReadFrequently: true });
  function luminance(color) {
    if (!CSS.supports("color", color)) throw Error("Invalid color " + color);
    canvas.clearRect(0, 0, 1, 1);
    canvas.fillStyle = color;
    canvas.fillRect(0, 0, 1, 1);
    const [r, g, b, alpha] = canvas.getImageData(0, 0, 1, 1).data;
    if (alpha !== 255) throw Error("Expected opaque color " + color);
    const linear = v => v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
    return 0.2126 * linear(r / 255) + 0.7152 * linear(g / 255) + 0.0722 * linear(b / 255);
  }
  const ratio = (x, y) => (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
  function probe(root, scope, theme) {
    const sample = root.appendChild(document.createElement("span"));
    const read = (classes, property, value) => {
      sample.className = classes;
      sample.removeAttribute("style");
      if (value) sample.style[property] = value;
      return getComputedStyle(sample)[property];
    };
    const check = (name, actual, expected, kind) => {
      if (expected !== actual) failures.push({ scope, name, kind, expected, actual });
    };
    const direct = (name, property, expected) => {
      const actual = read("external", property, "var(--" + name + ")");
      const raw = getComputedStyle(sample).getPropertyValue("--" + name).trim();
      check(name, raw ? actual : "(missing)", expected, "direct");
    };
    const font = value => read("", "fontFamily", value);
    for (const [name, [classes, property, token, blur]] of Object.entries(aliases)) {
      let value = theme ? theme[token] : inline[name];
      if (theme && blur !== undefined) {
        const stroke = theme.strokeWidthThin;
        value = `inset 0 ${stroke} ${parseFloat(stroke) * blur}px ${value}`;
      }
      const expected = read("", property, value);
      direct(name, property, expected);
      const utility = read(classes, property);
      // Tailwind pads its shadow stack with transparent rings and inset shadows.
      if (property !== "boxShadow" || !utility.includes(expected)) check(name, utility, expected, "utility");
    }
    direct("default-font-family", "fontFamily", font(theme?.fontFamilyBase ?? "'Geist Variable', sans-serif"));
    direct("default-mono-font-family", "fontFamily", font(theme?.fontFamilyMonospace ?? "ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace"));

    const bg = value => read("", "backgroundColor", value);
    for (const name of ["black", "white"]) {
      direct("color-" + name, "backgroundColor", bg(name));
      check(name, read("bg-" + name, "backgroundColor"), bg(name), "background");
      check(name, read("text-" + name, "color"), bg(name), "foreground");
      check(name, read("bg-" + name + "/50", "backgroundColor"), bg(`color-mix(in oklab,${name} 50%,transparent)`), "opacity");
    }
    // This consumer uses the global .dark ancestor variant, including around light children.
    const dark = scope.endsWith("-dark") || ["nested-light", "document", "body"].includes(scope);
    check("bg-white dark:bg-black", read("bg-white dark:bg-black", "backgroundColor"), bg(dark ? "black" : "white"), "variant");
    if (theme) {
      for (const [size, suffix] of Object.entries(sizes)) {
        const metric = key => typeof suffix === "number"
          ? parseFloat(theme[key + "Hero1000"]) * suffix + "px" : theme[key + suffix];
        check(size, read("text-" + size, "fontSize"), metric("fontSize"), "size");
        check(size, read("text-" + size, "lineHeight"), metric("lineHeight"), "line height");
      }
      for (const [role, [px, line, weight]] of Object.entries(roles)) {
        const classes = "fluent-type-" + role;
        check(role, read(classes, "fontFamily"), font(theme.fontFamilyBase), "role font");
        check(role, read(classes, "fontSize"), px + "px", "role size");
        check(role, read(classes, "lineHeight"), line + "px", "role line height");
        check(role, read(classes, "fontWeight"), String(weight), "role weight");
      }
    }
    check("font-serif", read("font-serif", "fontFamily"), font("ui-serif, Georgia, Cambria, 'Times New Roman', Times, serif"), "font");
    check("tracking-wide", read("tracking-wide", "letterSpacing"), read("", "letterSpacing", "0.025em"), "tracking");
    check("leading-normal", read("leading-normal", "lineHeight"), read("", "lineHeight", "1.5"), "line height");
    check("leading-[27px]", read("leading-[27px]", "lineHeight"), "27px", "line height");
    check("tnum", read("[font-feature-settings:'tnum']", "fontFeatureSettings"), '"tnum"', "feature settings");

    if (!theme || Object.hasOwn(window.themes, scope)) {
      const endpoints = theme && [
        ["background", luminance(bg("var(--background)")), luminance(theme.colorNeutralBackground1)],
        ["black", luminance(bg("var(--color-black)")), 0],
        ["white", luminance(bg("var(--color-white)")), 1],
      ];
      const last = {};
      for (const { name, family, level, anchor, nova } of shades) {
        const base = theme?.[anchor];
        if (theme && !CSS.supports("color", base)) throw Error(`Invalid Fluent anchor ${scope} ${name} ${anchor}`);
        const end = level < 500 ? "white" : "black";
        const value = !theme ? nova : level === 500 ? base : `color-mix(in oklab,${end} ${tint[level]}%,${base})`;
        const expected = bg(value);
        const actual = bg("var(--color-" + name + ")");
        check(name, actual, expected, "palette");
        check(name, read("bg-" + name, "backgroundColor"), expected, "palette utility");
        check(name, read("text-" + name + "/50", "color"), bg(`color-mix(in oklab,${value} 50%,transparent)`), "palette opacity");
        if (!theme) continue;
        const light = luminance(actual);
        const reference = luminance(expected);
        if (light >= last[family]) failures.push({ scope, name, kind: "non-monotonic", previous: last[family], light });
        last[family] = light;
        for (const [against, observed, baseline] of endpoints) {
          contrast.push({ scope, name, against, actual: ratio(light, observed), expected: ratio(reference, baseline) });
        }
      }
    }
    sample.remove();
  }
  if (window.fullPage) {
    probe(document.querySelector("#document"), "document", window.themes["web-dark"]);
    probe(document.body, "body", window.themes["web-dark"]);
  } else {
    probe(document.body, "nova", null);
    for (const [name, theme] of Object.entries(window.themes)) {
      probe(document.getElementById(name), name, theme);
    }
    const custom = document.querySelector("#custom");
    const section = custom.closest("[data-apvee-section]");
    const portal = [...document.querySelectorAll("body > [data-apvee-section][data-base-ui-portal]")]
      .find(node => getComputedStyle(node).getPropertyValue("--colorBrandBackground").trim() === window.themes.custom.colorBrandBackground);
    if (!portal || section.contains(portal)) throw Error("Missing detached custom portal");
    probe(portal, "portal", window.themes.custom);
    probe(document.querySelector("#nested-dark"), "nested-dark", window.themes["teams-dark"]);
    probe(document.querySelector("#nested-light"), "nested-light", window.themes.custom);
    const boundary = custom.appendChild(document.createElement("div"));
    boundary.style.cssText = "--colorBrandBackground:#123456;--fontFamilyBase:Georgia;--fontFamilyMonospace:Courier";
    boundary.dataset.tokenBoundary = "";
    probe(boundary, "boundary", { ...window.themes.custom, colorBrandBackground: "#123456", fontFamilyBase: "Georgia", fontFamilyMonospace: "Courier" });
    boundary.style.setProperty("--primary", "#137abc");
    const consumer = boundary.appendChild(document.createElement("span"));
    for (const direct of [false, true]) {
      consumer.className = direct ? "external" : "bg-primary";
      consumer.style.backgroundColor = direct ? "var(--color-primary)" : "";
      const actual = getComputedStyle(consumer).backgroundColor;
      if (actual !== "rgb(19, 122, 188)") failures.push({ scope: "consumer override", direct, actual });
    }
  }
  return { failures, contrast };
}

test("the pinned Tailwind palette has a Fluent anchor and interpolation for every shade", () => {
  const names = Object.keys(anchors).flatMap(family => Object.keys(tint).map(level => family + "-" + level));
  assert.deepEqual(shades.map(shade => shade.name).sort(), names.sort(),
    "Update the Fluent anchor and tint contract for added or removed Tailwind shades");
  assert.equal(Object.keys(anchors).length, 26);
  assert.equal(shades.length, 286);
});

test("compiled utilities and direct CSS reads follow the nearest Fluent token boundary", async t => {
  assert.deepEqual(Object.keys(aliases).sort(), Object.keys(inline).sort());
  assert.equal(Object.keys(aliases).length, 53);
  const js = await bundle();
  const browser = await playwright.chromium.launch();
  t.after(() => browser.close());
  const failures = [];
  const contrast = [];
  for (const fullPage of [false, true]) {
    const page = await browser.newPage({ reducedMotion: "reduce" });
    page.on("pageerror", e => failures.push({ scope: "page", message: e.message }));
    await page.setContent(`<!doctype html><div id="root"></div>`);
    await page.evaluate(value => { window.fullPage = value; }, fullPage);
    await page.addScriptTag({ content: js });
    await page.locator(fullPage ? "#document" : "#nested-light").waitFor({ state: "attached", timeout: 5000 });
    const result = await page.evaluate(inspect, { aliases, inline, shades, tint, sizes, roles });
    failures.push(...result.failures);
    contrast.push(...result.contrast);
    await page.close();
  }
  const out = join(workspace, "dist/validation/tokens");
  await mkdir(out, { recursive: true });
  const thresholds = [3, 4.5].map(minimum => ({
    minimum,
    below: contrast.filter(row => row.actual < minimum).length,
    regressions: contrast.filter(row => row.expected >= minimum && row.actual < minimum),
    improvements: contrast.filter(row => row.expected < minimum && row.actual >= minimum),
  }));
  await writeFile(join(out, "report.json"), JSON.stringify({ failures, thresholds, contrast }, null, 2));
  assert.equal(contrast.length, 6006);
  for (const { regressions, improvements } of thresholds) {
    assert.deepEqual(regressions, []);
    assert.deepEqual(improvements, []);
  }
  assert.equal(failures.length, 0, JSON.stringify(failures.slice(0, 4)));
});
