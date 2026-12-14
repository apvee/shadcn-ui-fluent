import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { tokens, webDarkTheme, webLightTheme } from "@fluentui/react-theme";

test("checked-in Fluent CSS is reproducible", () => {
  execFileSync(process.execPath, [fileURLToPath(new URL("./generate-theme.ts", import.meta.url)), "--check"]);
});

test("the browser stylesheet offers official fallbacks and provider-first aliases", async () => {
  const css = await readFile(new URL("../css/fluent.generated.css", import.meta.url), "utf8");
  assert.match(css, /--nova-fallback-colorBrandBackground: #0f6cbd/);
  assert.match(css, /--nova-fallback-colorBrandBackground: #115ea3/);
  assert.match(css, /--primary: var\(--fluent-colorBrandBackground\)/);
  assert.match(css, /--card: var\(--fluent-colorNeutralBackground1\)/);
  for (const alias of ["ring", "sidebar-ring"]) {
    assert.ok(css.includes(`--${alias}: var(--fluent-colorCompoundBrandStroke);`), alias);
  }
  assert.doesNotMatch(css, /^\s*--colorBrandBackground:/m);
});

test("all Fluent tokens retain their official values and provider-first aliases", async () => {
  const css = await readFile(new URL("../css/fluent.generated.css", import.meta.url), "utf8");
  const skin = '[data-skin="fluent"]';
  const boundary = `:is(${skin}, ${skin} .fui-FluentProvider, ${skin} [data-token-boundary])`;
  const blocks = Array.from(css.matchAll(/^(.+) \{\n([^}]+)\n\}/gm));

  function declarations(selector, prefix) {
    const matches = blocks.filter(([, name]) => name === selector);
    assert.equal(matches.length, 1, selector);
    const [, , body] = matches[0];
    const entries = Array.from(body.matchAll(/^  (--[\w-]+): (.*);$/gm), ([, name, value]) => [name, value])
      .filter(([name]) => name.startsWith(prefix));
    const values = new Map(entries);
    assert.equal(values.size, entries.length, `Duplicate declaration in ${selector}`);
    return values;
  }

  const light = declarations(skin, "--nova-fallback-");
  const dark = declarations(`${skin}.dark`, "--nova-fallback-");
  const aliases = declarations(boundary, "--fluent-");
  const official = Object.entries(tokens);
  assert.equal(official.length, 467);
  assert.equal(light.size, official.length);
  for (const [key, value] of dark) {
    assert.ok(light.has(key), key);
    assert.notEqual(value, light.get(key), `Redundant dark value for ${key}`);
  }
  assert.equal(aliases.size, official.length);

  const declared = new Set(Array.from(css.matchAll(/^  (--[\w-]+):/gm), ([, name]) => name));
  for (const [key, reference] of official) {
    const parsed = /^var\((--[\w-]+)(?:,\s*(\d+))?\)$/.exec(reference);
    assert.ok(parsed, key);
    const [, property, constant] = parsed;
    const expectedLight = webLightTheme[key] ?? constant;
    const expectedDark = webDarkTheme[key] ?? constant;
    const fallback = `--nova-fallback-${key}`;
    assert.notEqual(expectedLight, undefined, `Missing official light fallback for ${key}`);
    assert.notEqual(expectedDark, undefined, `Missing official dark fallback for ${key}`);
    assert.equal(light.get(fallback), String(expectedLight), `Light ${key}`);
    assert.equal(dark.get(fallback) ?? light.get(fallback), String(expectedDark), `Dark ${key}`);
    assert.equal(aliases.get(`--fluent-${key}`), `var(${property}, var(${fallback}))`, `Alias ${key}`);
    assert.ok(!declared.has(property), `Provider-owned ${property} is redeclared`);
  }
});

test("the Fluent radius scale uses the closest official token to each Nova radius", async () => {
  const css = await readFile(new URL("../css/fluent.generated.css", import.meta.url), "utf8");
  const nova = { xs: 2, sm: 6, md: 8, lg: 10, xl: 14, "2xl": 18, "3xl": 22, "4xl": 26 };
  const candidates = Object.keys(tokens)
    .filter((name) => name.startsWith("borderRadius") && name !== "borderRadiusCircular")
    .map((name) => ({ name, value: Number.parseFloat(webLightTheme[name]) }));

  for (const [size, pixels] of Object.entries(nova)) {
    const [{ name }] = candidates.toSorted((a, b) =>
      Math.abs(a.value - pixels) - Math.abs(b.value - pixels) || a.value - b.value);
    const reference = `var(--fluent-${name})`;
    assert.ok(css.includes(`--nova-radius-${size}: ${reference};`), size);
    assert.ok(css.includes(`--radius-${size}: ${reference};`), size);
    if (size === "lg") assert.ok(css.includes(`--radius: ${reference};`));
    assert.equal(webLightTheme[name], webDarkTheme[name]);
  }
});

test("Tailwind preserves structural classes and exposes semantic values", async () => {
  const { compile } = await import("tailwindcss");
  const theme = await readFile(new URL(import.meta.resolve("tailwindcss/theme.css")), "utf8");
  const css = await readFile(new URL("../css/fluent.generated.css", import.meta.url), "utf8");
  const colors = [...theme.matchAll(/--color-([a-z]+-\d+):/g)].map(m => m[1]);
  assert.equal(colors.length, 286);
  for (const name of colors) assert.ok(css.includes("  --color-" + name + ":"), name);
  const entry = await readFile(new URL("../css/tailwind.css", import.meta.url), "utf8");
  const compiler = await compile(theme + "\n" + css + entry.replace(/^@import .*$/gm, "") + "\n@tailwind utilities;");
  const compiled = compiler.build([
    "px-3", "size-4", "max-w-md", "sm:p-4", "gap-4", "max-w-4", "w-md",
    "px-(--space-x-md)", "py-(--space-y-md)", "bg-blue-500/50", "text-destructive-foreground",
    "text-sm", "shadow-md", "inset-shadow-sm", "ease-in", "duration-150",
    "fill-blue-500", "stroke-blue-700", "from-blue-500", "to-red-500", "border-(length:--stroke-thin)",
  ]);
  for (const value of [
    "fill: var(--color-blue-500)", "stroke: var(--color-blue-700)", "border-width: var(--stroke-thin)",
    "--tw-gradient-from: var(--color-blue-500)", "--tw-gradient-to: var(--color-red-500)",
    "padding-inline: calc(var(--spacing) * 3)", "width: calc(var(--spacing) * 4)",
    "max-width: calc(var(--spacing) * 4)", "gap: calc(var(--spacing) * 4)", "max-width: var(--container-md)",
    "padding-inline: var(--space-x-md)", "padding-block: var(--space-y-md)", "transition-duration: 150ms",
    "color: var(--destructive-foreground,", "font-size: var(--text-sm)", "var(--nova-inset-shadow-sm",
    "var(--nova-shadow-md", "var(--ease-in)", "var(--color-blue-500)",
  ]) assert.ok(compiled.includes(value), value);
  assert.ok((compiled.match(/@supports .*color-mix/g) ?? []).length < 5, "Palette fallback expansion");
  assert.doesNotMatch(css, /^  --(?:spacing|breakpoint|container)(?:-|:)/m);
});

test("every generated mapping resolves to a known variable without cycles", async () => {
  const css = await readFile(new URL("../css/fluent.generated.css", import.meta.url), "utf8");
  const variables = new Map(Array.from(css.matchAll(/^  (--[\w-]+): (.*);$/gm), m => [m[1], m[2]]));
  const provider = new Set(Object.values(tokens).map(value => value.match(/^var\((--[\w-]+)/)[1]));
  const checked = new Set();
  function visit(name, path) {
    if (provider.has(name) || checked.has(name)) return;
    assert.ok(variables.has(name), name);
    assert.ok(!path.includes(name), [...path, name].join(" -> "));
    for (const [, next] of variables.get(name).matchAll(/var\((--[\w-]+)/g)) visit(next, [...path, name]);
    checked.add(name);
  }
  for (const name of variables.keys()) visit(name, []);
  for (const [axis, direction] of [["x", "Horizontal"], ["y", "Vertical"]]) {
    const aliases = [...variables].filter(([key]) => key.startsWith(`--space-${axis}-`));
    assert.equal(aliases.length, 10);
    for (const [name, value] of aliases) {
      assert.ok(value.startsWith(`var(--fluent-spacing${direction}`), name);
    }
  }
});

test("Table ships through the theme entry point and uses provider-aware Fluent tokens", async () => {
  const entry = await readFile(new URL("../css/tailwind.css", import.meta.url), "utf8");
  const table = await readFile(new URL("../css/table.css", import.meta.url), "utf8");
  assert.ok(entry.includes('@import "./table.css"'));
  assert.doesNotMatch(table, /data-component|\.playground\b/);
  const names = new Set(Array.from(table.matchAll(/var\(--fluent-([\w-]+)\)/g), match => match[1]));
  for (const name of ["colorBrandBackground2", "colorNeutralStroke2", "colorStrokeFocus2", "shadow4"]) {
    assert.ok(names.has(name), name);
  }
  for (const name of names) assert.ok(Object.hasOwn(tokens, name), name);
});

test("Fluent variants use slot-scoped attributes without legacy class aliases", async () => {
  const variants = [
    ["table", "appearance", ["card"]],
    ["alerts", "intent", ["info", "success", "warning", "error"]],
    ["refinements", "appearance", ["filled-alternative", "outline", "subtle"]],
    ["fields", "appearance", ["underline", "filled-lighter", "filled-darker"]],
  ];
  for (const [file, attribute, values] of variants) {
    const css = await readFile(new URL(`../css/${file}.css`, import.meta.url), "utf8");
    assert.doesNotMatch(css, /\.(?:alert-(?:info|success|warning|error)|card-(?:filled-alternative|outline|subtle)|field-(?:underline|filled-lighter|filled-darker))\b/);
    for (const value of values) {
      const selector = `[data-${attribute}="${value}"]`;
      assert.ok(css.includes(selector), `${file}.css missing ${selector}`);
    }
  }
});
