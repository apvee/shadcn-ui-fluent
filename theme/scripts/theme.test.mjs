import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { readFile, readdir } from "node:fs/promises";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { brotliCompressSync, constants, gzipSync } from "node:zlib";
import { transform } from "lightningcss";
import postcss from "postcss";
import { tokens, typographyStyles, webDarkTheme, webLightTheme } from "@fluentui/react-theme";
import { accentTokens, fallbackName } from "./fluent-tokens.ts";
import { overrideTokens } from "./tailwind.ts";

const providerProperties = new Set(Object.values(tokens).map(value => value.match(/^var\((--[\w-]+)/)[1]));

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

test("compact fallback names are unique across the full provider catalog", () => {
  const keys = Object.keys(tokens);
  assert.equal(new Set(keys.map(fallbackName)).size, keys.length);
  assert.match(fallbackName("colorPaletteRedBackground3"), /^--nova-\d+$/);
  assert.equal(accentTokens.length, 20);
  for (const key of accentTokens) assert.equal(fallbackName(key), "--nova-fallback-" + key);
});

test("private fallback declarations use consecutive IDs without gaps for shared defaults", async () => {
  const css = await readFile(new URL("../css/fluent.generated.css", import.meta.url), "utf8");
  const ids = new Set(Array.from(css.matchAll(/^  --nova-(\d+):/gm), match => match[1]));
  assert.equal(ids.size, 236);
  let next = 0;
  for (const id of ids) assert.equal(id, String(next++));
});

test("numeric fallback names are reserved for shared defaults", () => {
  const script = `
    import { overrideTokens } from "./tailwind.ts";
    overrideTokens["42"] = "shadow2";
    await import("./generate-theme.ts");
  `;
  assert.throws(() => execFileSync(process.execPath, ["--input-type=module", "-e", script, "--", "--report"], {
    cwd: new URL(".", import.meta.url), stdio: "pipe",
  }), /Duplicate theme role: --nova-42/);
});

test("all Fluent tokens retain their official values and provider-first aliases", async () => {
  const css = await readFile(new URL("../css/fluent.generated.css", import.meta.url), "utf8");
  const skin = ".fluent";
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

  const palette = postcss.parse(css).nodes.find(node => node.name === "supports");
  assert.equal(palette.nodes[0].selector, boundary);
  assert.equal(palette.nodes[0].nodes.length, 286);
  const light = declarations(skin, "--nova-");
  const dark = declarations(`${skin}.dark`, "--nova-");
  const aliases = declarations(boundary, "--fluent-");
  const official = Object.entries(tokens);
  assert.equal(official.length, 467);
  const used = new Set();
  const pairs = new Map();
  const reserved = new Set(accentTokens.map(key => `--nova-fallback-${key}`));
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
    assert.notEqual(expectedLight, undefined, `Missing official light fallback for ${key}`);
    assert.notEqual(expectedDark, undefined, `Missing official dark fallback for ${key}`);
    const alias = aliases.get(`--fluent-${key}`);
    const named = alias?.match(/, var\((--nova-(?:fallback-[\w-]+|\d+))\)\)$/)?.[1];
    if (accentTokens.includes(key)) {
      assert.equal(named, `--nova-fallback-${key}`, key);
    } else {
      assert.ok(!reserved.has(named), `Accent leaked into ${key}`);
      assert.equal(Boolean(named), expectedLight !== expectedDark, key);
    }
    if (named) {
      used.add(named);
      assert.equal(alias, `var(${property}, var(${named}))`, key);
      assert.equal(light.get(named), String(expectedLight), `Light ${key}`);
      assert.equal(dark.get(named) ?? light.get(named), String(expectedDark), `Dark ${key}`);
      if (!reserved.has(named)) {
        const pair = JSON.stringify([expectedLight, expectedDark]);
        if (pairs.has(pair)) assert.equal(named, pairs.get(pair), `Duplicate fallback for ${key}`);
        pairs.set(pair, named);
      }
    } else {
      assert.equal(expectedLight, expectedDark, key);
      assert.equal(alias, `var(${property}, ${expectedLight})`, key);
    }
    assert.ok(!declared.has(property), `Provider-owned ${property} is redeclared`);
  }
  assert.deepEqual(used, new Set(light.keys()), "Unused fallback");
});

test("the Fluent radius scale keeps small, medium and large controls distinct", async () => {
  const css = await readFile(new URL("../css/fluent.generated.css", import.meta.url), "utf8");
  const steps = {
    xs: "Small", sm: "Medium", md: "Large", lg: "XLarge",
    xl: "2XLarge", "2xl": "3XLarge", "3xl": "4XLarge", "4xl": "4XLarge",
  };

  for (const [size, step] of Object.entries(steps)) {
    const name = `borderRadius${step}`;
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

function utilityRules(stylesheet) {
  const rules = new Map();
  postcss.parse(stylesheet).walkAtRules("utility", utility => {
    if (!utility.params.startsWith("fluent-")) return;
    assert.equal(utility.parent.type, "root", utility.params);
    assert.ok(!rules.has(utility.params), "Duplicate " + utility.params);
    assert.equal(utility.nodes.length, 1, utility.params);
    const [scope] = utility.nodes;
    assert.equal(scope.selector, ":where(.fluent) &" + (utility.params.startsWith("fluent-focus") ? ":focus-visible" : ""));
    rules.set(utility.params, scope);
  });
  return rules;
}

test("all official roles emit four scoped longhands", () => {
  const roles = utilityRules(styles.get("fluent.generated.css"));
  assert.equal(roles.size, 17);
  for (const [name, style] of Object.entries(typographyStyles)) {
    const role = name.replace(/([A-Z0-9])/g, "-$1").toLowerCase();
    const actual = roles.get("fluent-type-" + role);
    assert.equal(actual?.nodes.length, 4, role);
    const declarations = Object.fromEntries(actual.nodes.map(d => [d.prop, d.value]));
    for (const [property, value] of Object.entries(style)) {
      const css = property.replace(/[A-Z]/g, c => "-" + c.toLowerCase());
      assert.equal(declarations[css], value.replace("var(--", "var(--fluent-"), role + " " + css);
    }
  }
});

test("every generated mapping resolves to a known variable without cycles", async () => {
  const css = await readFile(new URL("../css/fluent.generated.css", import.meta.url), "utf8");
  // Scoped provider values override Tailwind defaults regardless of source order.
  const root = postcss.parse(css);
  const variables = new Map();
  const collect = decl => { variables.set(decl.prop, decl.value); };
  root.walkAtRules("theme", rule => rule.walkDecls(/^--/, collect));
  root.walkRules(rule => rule.walkDecls(/^--/, collect));
  const checked = new Set();
  function visit(name, path) {
    if (providerProperties.has(name) || checked.has(name)) return;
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

const styles = new Map();
const entryCss = await readFile(new URL("../css/tailwind.css", import.meta.url), "utf8");
for (const node of postcss.parse(entryCss).nodes) {
  if (node.type === "comment") continue;
  assert.equal(node.name, "import");
  const file = node.params.match(/^"\.\/([\w.-]+\.css)"$/)?.[1];
  assert.ok(file && !styles.has(file), "Invalid or duplicate import: " + node.params);
  const css = await readFile(new URL("../css/" + file, import.meta.url), "utf8");
  assert.doesNotMatch(css, /@import\b/, file);
  styles.set(file, css);
}
const overrides = [...styles].filter(([file]) => file !== "fluent.generated.css").map(([, css]) => css).join("\n");

test("theme CSS stays below the distribution size budgets", t => {
  // Measure the imported styles in cascade order, without the import statements.
  const source = Buffer.from([...styles.values()].join(""));
  const { code } = transform({ filename: "tailwind.css", code: source, minify: true });
  const sizes = {
    source: source.length,
    minified: code.length,
    gzip: gzipSync(code, { level: 9 }).length,
    brotli: brotliCompressSync(code, { params: { [constants.BROTLI_PARAM_QUALITY]: 11 } }).length,
  };
  // Include all 34 public utility registrations in the distribution budget.
  const limits = { source: 200_000, minified: 175_000, gzip: 24_500, brotli: 20_400 };
  t.diagnostic("Theme CSS bytes " + JSON.stringify(sizes));
  const failures = Object.entries(limits)
    .filter(([name, limit]) => sizes[name] >= limit)
    .map(([name, limit]) => `${name} must be below ${limit} bytes, got ${sizes[name]}`);
  assert.equal(failures.length, 0, failures.join("\n"));
});

test("the theme imports every stylesheet once and preserves cascade constraints", async () => {
  const files = await readdir(new URL("../css/", import.meta.url), { recursive: true });
  const order = [...styles.keys()];
  assert.deepEqual(new Set(["tailwind.css", ...order]), new Set(files.filter(file => file.endsWith(".css"))));
  assert.deepEqual(order, [
    "fluent.generated.css", "feedback.css", "calendar.css", "navigation.css", "surfaces.css",
    "table.css", "actions.css", "focus.css", "fields.css",
  ]);
  assert.ok(order.includes("focus.css") && order.indexOf("focus.css") < order.indexOf("fields.css"));
  for (const [family, slot] of Object.entries({
    actions: "toggle", feedback: "alert", surfaces: "card", navigation: "sidebar", calendar: "calendar",
  })) {
    assert.ok(styles.get(family + ".css")?.includes('[data-slot="' + slot + '"]'), family);
  }
  assert.ok(!styles.has("refinements.css") && !styles.has("alerts.css"));
});

test("composed sidebar buttons retain navigation motion before shared interaction states", () => {
  const button = overrides.indexOf(String.raw`.group\/button {`);
  const sidebar = overrides.indexOf("transition-property: background-color, color, width, height, padding, transform, rotate");
  const shared = overrides.lastIndexOf("background-color: var(--nova-action-hover)");
  assert.ok(button >= 0 && button < sidebar && sidebar < shared);
});

test("Table ships through the theme entry point and uses provider-aware Fluent tokens", () => {
  const table = styles.get("table.css");
  assert.doesNotMatch(table, /data-component|\.playground\b/);
  for (const name of ["nova-primary-subtle", "nova-border-subtle", "nova-focus-outline", "nova-shadow-sm"]) {
    assert.ok(table.includes("var(--" + name + ")"), name);
  }
});

const nativeClasses = {
  feedback: ["fluent-intent-info", "fluent-intent-success", "fluent-intent-warning", "fluent-intent-error"],
  surfaces: ["fluent-card-filled-alternative", "fluent-card-outline", "fluent-card-subtle"],
  fields: ["fluent-field-underline", "fluent-field-filled-lighter", "fluent-field-filled-darker"],
  table: ["fluent-table-card", "fluent-table-small", "fluent-table-extra-small"],
};

test("only the class scope and 13 native modifiers reach automatic selectors", () => {
  for (const [file, css] of styles) {
    const native = new Set(Array.from(css.matchAll(/\.(fluent-[\w-]+)/g), match => match[1]));
    assert.deepEqual(native, new Set(nativeClasses[file.replace(".css", "")]), file);
    assert.doesNotMatch(css, /\[data-(?:skin|intent|typography|appearance)\b/, file);
    assert.doesNotMatch(css, /\.(?:alert-(?:info|success|warning|error)|card-(?:filled-alternative|outline|subtle)|field-(?:underline|filled-lighter|filled-darker))\b/);
  }
  assert.doesNotMatch(styles.get("table.css"), /\[data-size\b/);
});

test("explicit info cancels destructive fallback", () => {
  const alerts = styles.get("feedback.css");
  assert.ok(alerts.includes(".text-destructive:not(.fluent-intent-info, .fluent-intent-success, .fluent-intent-warning)"));
  assert.match(alerts, /&\.fluent-intent-warning\s*\{\s*--nova-alert-icon: var\(--nova-warning-icon\)/);
});

test("Card surface does not suppress checked and disabled borders", () => {
  const cards = styles.get("surfaces.css");
  assert.equal(cards.match(/\.fluent-card-/g)?.length, 16);
  assert.ok(cards.includes("&:is(.fluent-card-outline, :has([data-card-selection]:checked, [data-card-selection]:disabled))::after"));
});

test("field classes reach the painted frame", () => {
  const fields = styles.get("fields.css");
  for (const name of nativeClasses.fields) {
    const frames = fields.match(/\[data-slot="native-select-wrapper"\][^\n]+ > \[data-slot="native-select"\]/g);
    assert.ok(frames?.some(selector => selector.includes("." + name)), name);
  }
  assert.ok(fields.includes(':not([data-slot="textarea"], [data-slot="input-group"]:has(> textarea))'));
});

test("Table resets its container and nested density", () => {
  const table = styles.get("table.css");
  assert.ok(table.includes('[data-slot="table-container"]:has(> [data-slot="table"].fluent-table-card)'));
  assert.match(table, /\.fluent \[data-slot="table"\] \{\s*--nova-table-height: 44px;\s*--nova-table-stroke: var\(--stroke-thin\)/);
  for (const [size, height] of [["small", 34], ["extra-small", 24]]) {
    assert.ok(table.includes(`:has(> [data-slot="table"].fluent-table-${size})`));
    assert.ok(table.includes(`&.fluent-table-${size} {\n    --nova-table-height: ${height}px;`));
  }
});

const customUtilities = {
  surfaces: [
    "fluent-surface-inverted", "fluent-surface-brand-subtle", "fluent-foreground-brand",
    "fluent-border-subtle", "fluent-border-interactive",
  ],
  feedback: [
    "fluent-status-success", "fluent-status-warning", "fluent-status-error",
    "fluent-foreground-success", "fluent-foreground-warning", "fluent-foreground-error",
  ],
  fields: ["fluent-foreground-invalid"],
  actions: ["fluent-link", "fluent-interactive", "fluent-interactive-subtle"],
  focus: ["fluent-focus", "fluent-focus-inset"],
};

test("custom names have one scoped owner", () => {
  for (const [file, names] of Object.entries(customUtilities)) {
    assert.deepEqual(new Set(utilityRules(styles.get(file + ".css")).keys()), new Set(names), file);
  }
  const graph = utilityRules([...styles.values()].join(""));
  assert.equal(graph.size, 34);
  assert.equal(new Set([...graph.keys(), ...Object.values(nativeClasses).flat()]).size, 47);
});

test("surfaces and statuses pair their paints while foregrounds own only ink", () => {
  const rules = utilityRules(overrides);
  function expectPaint(name, declarations) {
    const rule = rules.get("fluent-" + name);
    assert.ok(rule, name);
    assert.equal(rule.nodes.length, Object.keys(declarations).length, name);
    assert.deepEqual(Object.fromEntries(rule.nodes.map(d => [d.prop, d.value])), declarations, name);
  }
  for (const [name, role] of Object.entries({
    success: "success-foreground", warning: "warning-foreground", error: "danger-foreground-strong",
    invalid: "invalid-foreground", brand: "brand-foreground",
  })) expectPaint("foreground-" + name, { color: `var(--nova-${role})` });
  for (const [status, role] of [["success", "success"], ["warning", "warning"], ["error", "danger"]]) {
    expectPaint("status-" + status, {
      "background-color": `var(--nova-${role})`,
      color: `var(--nova-${role}-foreground)`,
      border: `var(--stroke-thin) solid var(--nova-${role}-border)`,
    });
  }
  expectPaint("surface-inverted", {
    "background-color": "var(--nova-inverted)", color: "var(--nova-inverted-foreground)",
  });
  expectPaint("surface-brand-subtle", {
    "background-color": "var(--nova-primary-subtle)", color: "var(--foreground)",
  });
  expectPaint("border-subtle", { "border-color": "var(--nova-border-subtle)" });
});

test("custom actions respect state priority without owning layout or hit testing", () => {
  const rules = utilityRules(overrides);
  for (const [name, properties] of [
    ["fluent-interactive", ["background-color", "color"]],
    ["fluent-interactive-subtle", ["background-color", "color"]],
    ["fluent-border-interactive", ["border-color"]],
    ["fluent-link", ["color", "text-decoration-line"]],
  ]) {
    const rule = rules.get(name);
    assert.ok(rule, name);
    const seen = new Set();
    rule.walkDecls(decl => { seen.add(decl.prop); });
    assert.deepEqual(seen, new Set(properties), name);
    const states = [];
    rule.walkRules(state => { states.push(state.selector); });
    const [active, disabled] = states.slice(-2);
    assert.match(active, /:active/);
    assert.match(active, /:focus-visible/);
    for (const condition of [":disabled", '[aria-disabled="true"]', '[data-disabled]:not([data-disabled="false"])']) {
      assert.ok(disabled.includes(condition), name);
    }
    const hover = rule.nodes.find(node => node.name === "media");
    assert.equal(hover?.params, "(hover: hover)");
    assert.ok(hover.nodes[0].selector.includes(":hover"));
    if (name !== "fluent-link") {
      for (const state of ['aria-pressed="true"', 'aria-selected="true"', 'aria-current="page"', 'aria-current="location"']) {
        assert.ok(states[0].includes(state), name);
      }
    }
  }
});

test("focus utilities keep distinct offsets and system highlight", () => {
  const rules = utilityRules(overrides);
  for (const [name, offset] of [["fluent-focus", "2px"], ["fluent-focus-inset", "calc(-1 * var(--stroke-thick))"]]) {
    const rule = rules.get(name);
    assert.ok(rule, name);
    assert.equal(rule.nodes.find(node => node.prop === "outline").value, "var(--stroke-thick) solid var(--nova-focus-outline)");
    assert.equal(rule.nodes.find(node => node.prop === "outline-offset").value, offset);
    const forced = rule.nodes.find(node => node.name === "media" && node.params === "(forced-colors: active)");
    assert.equal(forced?.nodes[0].prop, "outline-color");
    assert.equal(forced?.nodes[0].value, "Highlight");
  }
});

test("only optional visual classes produce responsive candidates", async () => {
  const { compile } = await import("tailwindcss");
  const theme = await readFile(new URL(import.meta.resolve("tailwindcss/theme.css")), "utf8");
  const compiler = await compile(theme + [...styles.values()].join("") + "\n@tailwind utilities;");
  const names = [...Object.values(customUtilities).flat(), ...utilityRules(styles.get("fluent.generated.css")).keys()];
  const prefixed = [...names, ...Object.values(nativeClasses).flat()].map(name => "md:" + name);
  const compiled = compiler.build(prefixed);
  const actual = [...compiled.matchAll(/:where\(\.fluent\) \.md\\:(fluent-[\w-]+)(?::focus-visible)?\s*\{/g)].map(match => match[1]);
  assert.deepEqual(actual.sort(), names.sort());
  for (const name of names) assert.ok(!compiled.includes("." + name + " {"), name);
});

test("destructive fills, validation and charts follow independent Fluent roles", async () => {
  const css = await readFile(new URL("../css/fluent.generated.css", import.meta.url), "utf8");
  assert.ok(css.includes("--destructive: var(--fluent-colorStatusDangerBackground3);"));
  assert.ok(css.includes("--chart-5: var(--fluent-colorPaletteRedBackground3);"));
  const fields = await readFile(new URL("../css/fields.css", import.meta.url), "utf8");
  assert.match(fields, /field-error"\] \{\s*color: var\(--nova-invalid-foreground\)/);
  assert.ok(fields.includes("--nova-field-stroke: var(--nova-invalid-border)"));
});

test("inset blur is independent of radius and layout density", async () => {
  const css = await readFile(new URL("../css/fluent.generated.css", import.meta.url), "utf8");
  const shadows = css.match(/^  --nova-inset-shadow-.*$/gm);
  assert.equal(shadows.length, 3);
  for (const value of shadows) {
    assert.doesNotMatch(value, /borderRadius|spacing/);
    assert.match(value, /strokeWidthThin.*colorNeutralShadowKey/);
  }
});

test("override geometry follows scoped scales and preserves independent axes", () => {
  const surfaces = styles.get("surfaces.css");
  const fields = styles.get("fields.css");
  const table = styles.get("table.css");
  for (const [css, names] of [
    [surfaces, ["radius-lg", "nova-shadow-2xl", "font-weight-semibold"]],
    [fields, ["radius-xs", "space-y-sm", "duration-normal", "nova-duration-ultra-fast", "ease-in", "ease-out"]],
    [table, ["nova-radius-control", "nova-shadow-sm", "stroke-thick", "text-sm--line-height"]],
    [overrides, ["nova-radius-circular", "nova-duration-faster", "nova-ease-linear"]],
  ]) {
    for (const name of names) assert.ok(css.includes("var(--" + name + ")"), name);
  }
  assert.doesNotMatch(styles.get("feedback.css"), /\[data-slot="alert"\]\s*\{[^}]*border-radius:/);
  assert.equal(overrides.match(/border-radius: var\(--nova-radius-control\)/g)?.length, 3);
  assert.doesNotMatch(surfaces, /\[data-slot="alert-dialog-content"\][^{]*\{[^}]*border-radius:/);

  assert.match(fields, /width: var\(--space-x-sm\);\s*height: var\(--space-y-sm\)/);
});

function contrast(ink, surface) {
  const luminance = hex => [1, 3, 5].reduce((sum, offset, index) => {
    const c = parseInt(hex.slice(offset, offset + 2), 16) / 255;
    const linear = c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
    return sum + linear * [0.2126, 0.7152, 0.0722][index];
  }, 0);
  const [dark, light] = [ink, surface].map(luminance).sort((a, b) => a - b);
  return (light + 0.05) / (dark + 0.05);
}

test("pressed links keep readable foreground on neutral surfaces", () => {
  // The official pressed link token remains a public input but fails on dark panels.
  const background = webDarkTheme.colorNeutralBackground1;
  assert.ok(contrast(webDarkTheme.colorBrandForegroundLinkPressed, background) < 4.5);
  for (const theme of [webLightTheme, webDarkTheme]) {
    for (const ink of [
      theme.colorBrandForegroundLink, theme.colorBrandForegroundLinkHover,
      theme.colorNeutralForeground1, theme.colorPaletteRedForeground1,
    ]) assert.ok(contrast(ink, theme.colorNeutralBackground1) >= 4.5, ink);
  }
  assert.match(styles.get("surfaces.css"), /a\[href\]:not\([^}]+&:hover \{[^}]+\}\s*&:active \{ color: var\(--foreground\)/);
  assert.match(styles.get("actions.css"), /&\.hover\\:underline \{[^}]+--nova-action-pressed-text: var\(--foreground\)/);
  const link = utilityRules(overrides).get("fluent-link");
  assert.ok(link.nodes.some(node => node.prop === "text-decoration-line" && node.value === "underline"));
  assert.equal(link.nodes.find(node => node.selector?.includes(":active"))?.nodes[0].value, "var(--foreground)");
});

test("destructive actions use foreground ink on subtle surfaces", () => {
  const css = styles.get("actions.css");
  assert.ok(css.includes('[class~="data-[variant=destructive]:text-destructive"]'));
  assert.doesNotMatch(css, /--destructive: var\(--nova-danger-foreground/);
  assert.ok(css.includes("color: var(--nova-danger-foreground-strong)"));
  assert.match(css, /& > svg \{\s*--destructive: currentColor;/);
  assert.ok(css.includes(String.raw`.bg-destructive\/10.text-destructive`));
  for (const theme of [webLightTheme, webDarkTheme]) {
    for (const [ink, surface] of [
      [theme.colorNeutralForegroundOnBrand, theme.colorStatusDangerBackground3],
      [theme.colorStatusDangerForeground2, theme.colorNeutralBackground1],
      [theme.colorStatusDangerForeground1, theme.colorStatusDangerBackground1],
      [theme.colorStatusDangerForeground2, theme.colorStatusDangerBackground2],
    ]) {
      assert.ok(contrast(ink, surface) >= 4.5, `${ink} on ${surface}`);
    }
  }
});

test("private roles resolve locally without adding Tailwind utilities", async () => {
  const report = JSON.parse(execFileSync(process.execPath, [
    fileURLToPath(new URL("./generate-theme.ts", import.meta.url)), "--report",
  ]));
  assert.equal(report.overrideTokens["radius-control"], "borderRadiusMedium");
  assert.equal(report.overrideTokens["radius-circular"], "borderRadiusCircular");
  assert.equal(report.overrideTokens["duration-faster"], "durationFaster");
  assert.equal(report.overrideTokens["primary-hover"], "colorBrandBackgroundHover");
  const css = await readFile(new URL("../css/fluent.generated.css", import.meta.url), "utf8");
  const roles = new Map();
  postcss.parse(css).walkDecls(/^--nova-/, decl => {
    const name = decl.prop.slice("--nova-".length);
    if (!Object.hasOwn(overrideTokens, name)) return;
    assert.ok(decl.parent.selector?.includes("[data-token-boundary]"), decl.prop);
    assert.ok(!roles.has(name), decl.prop);
    roles.set(name, decl.value);
  });
  assert.deepEqual(report.overrideTokens, overrideTokens);
  for (const [name, key] of Object.entries(overrideTokens)) {
    assert.equal(roles.get(name), "var(--fluent-" + key + ")", name);
  }
});

function checkGeometryAndColor(decl, file, where) {
  if (file !== "index.css") assert.doesNotMatch(decl.value, /#[\da-f]{3,8}\b|\b(?:rgb|hsl|oklch)a?\(/i, where);
  if (/^(padding|margin)$/.test(decl.prop)) assert.doesNotMatch(decl.value, /^var\(--space-x-[\w-]+\)$/, where);
}

function inspectOverrides(css, file, used, declared = new Set()) {
  postcss.parse(css, { from: file }).walkDecls(decl => {
    const where = file + ":" + decl.source.start.line + " " + decl.prop;
    if (decl.prop.startsWith("--nova-")) {
      assert.ok(!Object.hasOwn(overrideTokens, decl.prop.slice("--nova-".length)), where + " shadows a private role");
      declared.add(decl.prop);
    }
    function check(name) {
      assert.ok(!providerProperties.has(name) && !/^--(?:fluent-|nova-(?:fallback-|f-|\d+$))/.test(name),
        where + " directly uses " + name);
    }
    check(decl.prop);
    for (const [, name] of decl.value.matchAll(/var\(\s*(--[\w-]+)/gi)) {
      check(name);
      if (name.startsWith("--nova-")) used.add(name);
    }
    checkGeometryAndColor(decl, file, where);
  });
}

function checkConsumers(roles, used, declared) {
  for (const name of used) assert.ok(declared.has(name), "Unknown variable: " + name);
  for (const name of Object.keys(roles)) {
    assert.ok(used.has("--nova-" + name), "Unused private role: " + name);
  }
}

test("override guard catches raw provider names, nested fallbacks and unused roles", () => {
  const used = new Set();
  for (const name of ["--nova-42", "--nova-f-42", "--fluent-shadow4", "--colorNeutralStroke1"]) {
    for (const decl of [name + ": red", "color: var(--color, var(" + name + "))"]) {
      assert.throws(() => inspectOverrides("a { " + decl + " }", "sample.css", used), /directly uses/);
    }
  }
  assert.throws(() => inspectOverrides("a { --nova-link: red }", "sample.css", used), /shadows a private role/);
  assert.throws(() => checkConsumers({}, new Set(["--nova-typo"]), new Set()), /Unknown variable/);
  for (const value of [
    "1px solid var(--colorNeutralStroke1)", "var(--border, var( --fluent-shadow4))",
    "var(--nova-fallback-colorBrandBackground)", "var(--nova-f-42)",
  ]) {
    assert.throws(() => inspectOverrides("a { border: " + value + " }", "sample.css", used),
      /sample.css:1 border directly uses --/);
  }
  inspectOverrides("/* var(--fluent-shadow4) */ a { color: var(--nova-link) }", "sample.css", used);
  const declared = new Set(["--nova-link"]);
  checkConsumers({ link: "colorBrandForegroundLink" }, used, declared);
  assert.throws(() => checkConsumers({ orphan: "shadow2" }, used, declared), /Unused private role: orphan/);
});

test("all handwritten theme styles consume scoped roles and every private role is used", async () => {
  const used = new Set();
  const declared = new Set();
  const generated = await readFile(new URL("../css/fluent.generated.css", import.meta.url), "utf8");
  postcss.parse(generated).walkDecls(/^--nova-/, decl => declared.add(decl.prop));
  for (const [file, css] of styles) {
    if (file !== "fluent.generated.css") inspectOverrides(css, file, used, declared);
  }
  checkConsumers(overrideTokens, used, declared);
});

function checkAppReferences(source, file) {
  const privateName = source.match(/--nova-[\w-]+/);
  assert.ok(!privateName, file + " consumes " + privateName?.[0]);
  for (const [, token] of source.matchAll(/--fluent-([\w-]+)/g)) {
    assert.ok(Object.hasOwn(tokens, token), file + " unknown Fluent alias " + token);
  }
  if (!file.endsWith(".css") || file.startsWith("demos/upstream/")) return;
  postcss.parse(source, { from: file }).walkDecls(decl => {
    const where = file + ":" + decl.source.start.line + " " + decl.prop;
    for (const [, name] of decl.value.matchAll(/var\(\s*(--[\w-]+)/gi)) {
      assert.ok(!providerProperties.has(name), where + " directly uses " + name);
    }
    checkGeometryAndColor(decl, file, where);
  });
}

test("app examples can read public aliases but cannot rely on private implementation names", async () => {
  checkAppReferences("a { color: var(--fluent-colorBrandForeground1) }", "valid.css");
  for (const source of ["a { --nova-42: red }", 'className="text-(--nova-link)"', "var(--a, var(--nova-f-42))"]) {
    assert.throws(() => checkAppReferences(source, "bad.tsx"), /bad.tsx consumes --nova-/);
  }
  for (const bad of [
    "color: var(--colorNeutralStroke1)", "color: var(--fluent-colorBrandbackground)",
    "color: #888", "padding: var(--space-x-md)",
  ]) assert.throws(() => checkAppReferences("a { " + bad + " }", "bad.css"), /bad.css/);
  const dir = new URL("../../playground/src/", import.meta.url);
  for (const file of await readdir(dir, { recursive: true })) {
    if (!/\.(?:css|tsx?)$/.test(file) || file === "demos/preview/gallery-accents.generated.css") continue;
    checkAppReferences(await readFile(new URL(file, dir), "utf8"), file);
  }
});

test("Nova owns the default popover surface on toasts and alert dialogs", () => {
  const rules = postcss.parse(overrides);
  for (const slot of ["toast", "alert-dialog-content"]) {
    const receiver = '[data-slot="' + slot + '"]';
    const matches = [];
    rules.walkRules(rule => {
      if (rule.selector.includes(receiver) && !rule.selector.includes(">")) matches.push(rule);
    });
    assert.ok(matches.length > 0, slot);
    for (const rule of matches) {
      assert.ok(!rule.nodes.some(node => ["background-color", "color"].includes(node.prop)), slot);
    }
  }
});

test("the scope is available without a source scan and leaves Tailwind utility names alone", async () => {
  const { compile } = await import("tailwindcss");
  const compiler = await compile([...styles.values(), "@tailwind utilities;"].join("\n"));
  const core = compiler.build([]);
  for (const slot of ["dialog-footer", "table-head", "context-menu-content"]) {
    assert.ok(core.split("}").some(rule => rule.includes(".fluent:where(.fluent) :where(") &&
      rule.includes(slot) && /(?:block-size|min-inline-size):/.test(rule)), slot);
  }
  for (const [file, css] of styles) {
    postcss.parse(css).walkAtRules("utility", rule => {
      if (rule.params === "fluent") {
        for (const child of rule.nodes) {
          assert.equal(child.type, "rule", file);
          assert.ok(child.selector.startsWith("&:where(.fluent) :where("), child.selector);
        }
      } else {
        assert.match(rule.params, /^fluent-/, file + " extends " + rule.params);
      }
    });
  }
});
