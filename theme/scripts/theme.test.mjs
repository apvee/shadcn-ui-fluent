import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { readFile, readdir } from "node:fs/promises";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { brotliCompressSync, constants, gzipSync } from "node:zlib";
import { transform } from "lightningcss";
import postcss from "postcss";
import { tokens, typographyStyles, webDarkTheme, webLightTheme } from "@fluentui/react-theme";

const providerProperties = new Map(Object.entries(tokens).map(([key, value]) => ["--" + key, value]));
const tailwindTheme = await readFile(new URL(import.meta.resolve("tailwindcss/theme.css")), "utf8");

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

test("checked-in Fluent CSS is reproducible", () => {
  execFileSync(process.execPath, [fileURLToPath(new URL("./generate-theme.ts", import.meta.url)), "--check"]);
});

const report = JSON.parse(execFileSync(process.execPath, [
  fileURLToPath(new URL("./generate-theme.ts", import.meta.url)), "--report",
]));

test("the catalog preserves official references including the eight z-index defaults", () => {
  assert.deepEqual(Object.keys(report).sort(), [
    "defaults", "palette", "radius", "references", "semanticTokens", "shadows", "tailwindTokens",
  ]);
  assert.deepEqual(report.references, tokens);
  assert.equal(providerProperties.size, 467);
  const zIndex = {
    zIndexBackground: "var(--zIndexBackground, 0)",
    zIndexContent: "var(--zIndexContent, 1)",
    zIndexOverlay: "var(--zIndexOverlay, 1000)",
    zIndexPopup: "var(--zIndexPopup, 2000)",
    zIndexMessages: "var(--zIndexMessages, 3000)",
    zIndexFloating: "var(--zIndexFloating, 4000)",
    zIndexPriority: "var(--zIndexPriority, 5000)",
    zIndexDebug: "var(--zIndexDebug, 6000)",
  };
  const keys = Object.keys(tokens).filter(key => !Object.hasOwn(zIndex, key)).sort();
  for (const theme of [webLightTheme, webDarkTheme]) assert.deepEqual(Object.keys(theme).sort(), keys);
  for (const key of keys) assert.match(report.references[key], /^var\(--[\w-]+\)$/, key);
  for (const [key, ref] of Object.entries(zIndex)) assert.equal(report.references[key], ref);
});

test("provider boundaries recompute semantic roles without redefining native properties or web defaults", () => {
  const root = postcss.parse(styles.get("fluent.generated.css"));
  const boundary = ":is(.fluent, .fluent .fui-FluentProvider, .fluent [data-token-boundary])";
  const palette = root.nodes.find(node => node.name === "supports");
  assert.equal(palette.nodes[0].selector, boundary);
  assert.equal(palette.nodes[0].nodes.length, 286);
  const scoped = new Map();
  root.walkDecls(decl => {
    assert.doesNotMatch(decl.toString(), /\b(?:NaN|undefined)\b/);
    if (decl.parent.type !== "rule" || !decl.prop.startsWith("--")) return;
    if (/^--nova-space-[xy](-reverse)?$/.test(decl.prop)) {
      assert.equal(decl.parent.selector, ":where(& > :not(:last-child))");
      assert.equal(decl.parent.parent.name, "scope");
      return;
    }
    if (decl.prop === "--nova-time") {
      assert.equal(decl.parent.selector, "&:where(.fluent,.fluent *)");
      assert.equal(decl.parent.parent.parent.params, "animate-*");
      return;
    }
    assert.equal(decl.parent.selector, boundary, decl.prop);
    assert.ok(!scoped.has(decl.prop), "Duplicate " + decl.prop);
    scoped.set(decl.prop, decl.value);
  });
  assert.equal(Object.keys(report.semanticTokens).length, 32);
  for (const [name, key] of Object.entries(report.semanticTokens)) {
    assert.equal(scoped.get("--" + name), tokens[key], name);
  }
  assert.equal(scoped.get("--primary"), tokens.colorBrandBackground);
  assert.equal(scoped.get("--primary-foreground"), tokens.colorNeutralForegroundOnBrand);
  assert.equal(scoped.get("--card"), tokens.colorNeutralBackground1);
  assert.equal(scoped.get("--background"), tokens.colorNeutralBackground1);
  assert.equal(scoped.get("--foreground"), tokens.colorNeutralForeground1);
  assert.equal(scoped.get("--border"), tokens.colorNeutralStroke1);
  for (const name of ["--ring", "--sidebar-ring"]) assert.equal(scoped.get(name), tokens.colorCompoundBrandStroke);
});

test("the first paint styles the provider and gives detached section portals only inherited styles", () => {
  const css = postcss.parse(styles.get("fluent.generated.css"));
  const inherited = {
    color: tokens.colorNeutralForeground1,
    "font-family": tokens.fontFamilyBase,
    "font-size": tokens.fontSizeBase300,
    "line-height": tokens.lineHeightBase300,
    "font-weight": tokens.fontWeightRegular,
    "text-align": "start",
  };
  const provider = {};
  const portal = {};
  const light = {};
  const dark = {};
  const targets = new Map([
    [":where(.fui-FluentProvider.fluent)", provider],
    [":where([data-apvee-section][data-base-ui-portal])", portal],
    [":where(.fluent)", light],
    [":where(.fluent.dark)", dark],
  ]);
  css.walkAtRules("layer", layer => {
    if (layer.params !== "base") return;
    layer.walkRules(rule => {
      for (const selector of rule.selectors) {
        const target = targets.get(selector);
        assert.ok(target, selector);
        rule.walkDecls(d => { target[d.prop] = d.value; });
      }
    });
  });
  assert.deepEqual(provider, { "background-color": tokens.colorNeutralBackground1, ...inherited });
  assert.deepEqual(portal, inherited);
  assert.deepEqual(light, { "color-scheme": "light" });
  assert.deepEqual(dark, { "color-scheme": "dark" });
});

test("the radius aliases reference all eight Fluent steps", async () => {
  const css = await readFile(new URL("../css/fluent.generated.css", import.meta.url), "utf8");
  const steps = {
    xs: "Small", sm: "Medium", md: "Large", lg: "XLarge",
    xl: "2XLarge", "2xl": "3XLarge", "3xl": "4XLarge", "4xl": "5XLarge",
  };

  for (const [size, step] of Object.entries(steps)) {
    const name = `borderRadius${step}`;
    const reference = tokens[name];
    assert.ok(css.includes(`--nova-radius-${size}: ${reference};`), size);
    assert.ok(css.includes(`--radius-${size}: ${reference};`), size);
    if (size === "lg") assert.ok(css.includes(`--radius: ${reference};`));
    assert.equal(webLightTheme[name], webDarkTheme[name]);
  }
});

test("the palette keeps Tailwind order and mixes each shade with its own Fluent anchor", () => {
  const names = Array.from(tailwindTheme.matchAll(/^  (--color-[a-z]+-\d+):/gm), m => m[1]);
  const root = postcss.parse(styles.get("fluent.generated.css"));
  const palette = root.nodes.find(node => node.name === "supports").first;
  assert.deepEqual(palette.nodes.map(decl => decl.prop), names);
  const references = new Set(providerProperties.values());
  for (const { prop, value } of palette.nodes) {
    const level = Number(prop.split("-").at(-1));
    if (level === 500) {
      assert.ok(references.has(value), prop);
      continue;
    }
    const anchor = prop.replace(/\d+$/, "500");
    const end = level < 500 ? "#fff" : "#000";
    assert.match(value, new RegExp(`^color-mix\\(in oklab,${end} [1-9]\\d?%,var\\(${anchor}\\)\\)$`), prop);
  }
});

test("Tailwind preserves structural classes and exposes semantic values", async () => {
  const { compile } = await import("tailwindcss");
  const css = await readFile(new URL("../css/fluent.generated.css", import.meta.url), "utf8");
  const entry = await readFile(new URL("../css/tailwind.css", import.meta.url), "utf8");
  const compiler = await compile(tailwindTheme + "\n" + css + entry.replace(/^@import .*$/gm, "") + "\n@tailwind utilities;");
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
      assert.equal(declarations[css], value, role + " " + css);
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
  root.walkAtRules("utility", rule => rule.walkDecls(/^--/, collect));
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
      assert.ok(value.startsWith(`var(--spacing${direction}`), name);
    }
  }
});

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
  const limits = { source: 135_000, minified: 110_000, gzip: 17_000, brotli: 15_000 };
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
    assert.ok(styles.get(family + ".css")?.includes(`[data-slot=${slot}]`), family);
  }
  assert.ok(!styles.has("refinements.css") && !styles.has("alerts.css"));
});

test("composed sidebar buttons retain navigation motion before shared interaction states", () => {
  const button = overrides.indexOf(String.raw`.group\/button {`);
  const sidebar = overrides.indexOf("transition-property: background-color, color, width, height, padding, transform, rotate");
  const shared = overrides.lastIndexOf("background-color: var(--nova-hover)");
  assert.ok(button >= 0 && button < sidebar && sidebar < shared);
});

test("Table ships through the theme entry point and uses provider-aware Fluent tokens", () => {
  const table = styles.get("table.css");
  assert.doesNotMatch(table, /data-component|\.playground\b/);
  for (const value of [tokens.colorBrandBackground2, tokens.colorNeutralStroke2, tokens.colorStrokeFocus2, "var(--nova-shadow-sm)"]) {
    assert.ok(table.includes(value), value);
  }
});

const nativeClasses = {
  feedback: ["fluent-intent-info", "fluent-intent-success", "fluent-intent-warning", "fluent-intent-error",
    "fluent-toast-inverted", "fluent-toast-fade"],
  surfaces: ["fluent-card-filled-alternative", "fluent-card-outline", "fluent-card-subtle"],
  fields: ["fluent-field-underline", "fluent-field-filled-lighter", "fluent-field-filled-darker"],
  table: ["fluent-table-card", "fluent-table-small", "fluent-table-extra-small"],
};

test("only the class scope and 15 native modifiers reach automatic selectors", () => {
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
  assert.match(alerts, /&\.fluent-intent-warning\s*\{\s*--nova-alert-icon: var\(--colorStatusWarningForeground3\)/);
});

test("Card surface does not suppress checked and disabled borders", () => {
  const cards = styles.get("surfaces.css");
  assert.equal(cards.match(/\.fluent-card-/g)?.length, 16);
  assert.ok(cards.includes("&:is(.fluent-card-outline, :has([data-card-selection]:checked, [data-card-selection]:disabled))::after"));
});

test("field classes reach the painted frame", () => {
  const fields = styles.get("fields.css");
  for (const name of nativeClasses.fields) {
    const frames = fields.match(/\[data-slot=native-select-wrapper\][^\n]+ > \[data-slot=native-select\]/g);
    assert.ok(frames?.some(selector => selector.includes("." + name)), name);
  }
  assert.ok(fields.includes(":not([data-slot=textarea], [data-slot=input-group]:has(> textarea))"));
});

test("Table resets its container and nested density", () => {
  const table = styles.get("table.css");
  assert.ok(table.includes("[data-slot=table-container]:has(> [data-slot=table].fluent-table-card)"));
  assert.doesNotMatch(table, /\.fluent \[data-slot=table\] \{[^{}]*--nova-table-height:/);
  assert.ok(table.includes(":has(> [data-slot=table]:is(.fluent-table-small, .fluent-table-extra-small))"));
  for (const [size, height] of [["small", 34], ["extra-small", 24]]) {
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
  assert.equal(new Set([...graph.keys(), ...Object.values(nativeClasses).flat()]).size, 49);
});

test("surfaces and statuses pair their paints while foregrounds own only ink", () => {
  const rules = utilityRules(overrides);
  function expectPaint(name, declarations) {
    const rule = rules.get("fluent-" + name);
    assert.ok(rule, name);
    assert.equal(rule.nodes.length, Object.keys(declarations).length, name);
    assert.deepEqual(Object.fromEntries(rule.nodes.map(d => [d.prop, d.value])), declarations, name);
  }
  for (const [name, color] of Object.entries({
    success: tokens.colorStatusSuccessForeground1, warning: tokens.colorStatusWarningForeground1,
    error: tokens.colorStatusDangerForeground2, invalid: tokens.colorPaletteRedForeground1,
    brand: tokens.colorCompoundBrandForeground1,
  })) expectPaint("foreground-" + name, { color });
  for (const [status, role] of [["success", "Success"], ["warning", "Warning"], ["error", "Danger"]]) {
    expectPaint("status-" + status, {
      "background-color": tokens[`colorStatus${role}Background1`],
      color: tokens[`colorStatus${role}Foreground1`],
      border: `var(--stroke-thin) solid ${tokens[`colorStatus${role}Border1`]}`,
    });
  }
  expectPaint("surface-inverted", {
    "background-color": tokens.colorNeutralBackgroundInverted, color: tokens.colorNeutralForegroundInverted2,
  });
  expectPaint("surface-brand-subtle", {
    "background-color": tokens.colorBrandBackground2, color: "var(--foreground)",
  });
  expectPaint("border-subtle", { "border-color": tokens.colorNeutralStroke2 });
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
    for (const condition of [":disabled", "[aria-disabled=true]", "[data-disabled]:not([data-disabled=false])"]) {
      assert.ok(disabled.includes(condition), name);
    }
    const hover = rule.nodes.find(node => node.name === "media");
    assert.equal(hover?.params, "(hover: hover)");
    assert.ok(hover.nodes[0].selector.includes(":hover"));
    if (name !== "fluent-link") {
      for (const state of ["aria-pressed=true", "aria-selected=true", "aria-current=page", "aria-current=location"]) {
        assert.ok(states[0].includes(state), name);
      }
    }
  }
});

test("focus rings read the provider stroke directly", () => {
  for (const [file, css] of styles) assert.ok(!css.includes("--nova-focus-width"), file);
  const focus = styles.get("focus.css");
  assert.ok(focus.includes(`calc(${tokens.strokeWidthThin} + var(--tw-ring-offset-width))`));
  for (const file of ["focus.css", "fields.css"]) {
    assert.ok(styles.get(file).includes(`outline: ${tokens.strokeWidthThin} solid Highlight`), file);
  }
  assert.ok(styles.get("fields.css").includes(`--nova-field-focus-shadow: 0 0 0 ${tokens.strokeWidthThin} `));
});

test("focus utilities keep distinct offsets and system highlight", () => {
  const rules = utilityRules(overrides);
  for (const [name, offset] of [["fluent-focus", "2px"], ["fluent-focus-inset", "calc(-1 * var(--stroke-thick))"]]) {
    const rule = rules.get(name);
    assert.ok(rule, name);
    assert.equal(rule.nodes.find(node => node.prop === "outline").value, `var(--stroke-thick) solid ${tokens.colorStrokeFocus2}`);
    assert.equal(rule.nodes.find(node => node.prop === "outline-offset").value, offset);
    const forced = rule.nodes.find(node => node.name === "media" && node.params === "(forced-colors: active)");
    assert.equal(forced?.nodes[0].prop, "outline-color");
    assert.equal(forced?.nodes[0].value, "Highlight");
  }
});

test("only optional visual classes produce responsive candidates", async () => {
  const { compile } = await import("tailwindcss");
  const compiler = await compile(tailwindTheme + [...styles.values()].join("") + "\n@tailwind utilities;");
  const names = [...Object.values(customUtilities).flat(), ...utilityRules(styles.get("fluent.generated.css")).keys()];
  const prefixed = [...names, ...Object.values(nativeClasses).flat()].map(name => "md:" + name);
  const compiled = compiler.build(prefixed);
  const actual = [...compiled.matchAll(/:where\(\.fluent\) \.md\\:(fluent-[\w-]+)(?::focus-visible)?\s*\{/g)].map(match => match[1]);
  assert.deepEqual(actual.sort(), names.sort());
  for (const name of names) assert.ok(!compiled.includes("." + name + " {"), name);
});

test("destructive fills, validation and charts follow independent Fluent roles", async () => {
  const css = await readFile(new URL("../css/fluent.generated.css", import.meta.url), "utf8");
  assert.ok(css.includes("--destructive: var(--colorStatusDangerBackground3);"));
  assert.ok(css.includes("--chart-5: var(--colorPaletteRedBackground3);"));
  const fields = await readFile(new URL("../css/fields.css", import.meta.url), "utf8");
  assert.match(fields, /field-error\] \{\s*color: var\(--colorPaletteRedForeground1\)/);
  assert.ok(fields.includes("--nova-field-stroke: " + tokens.colorPaletteRedBorder2));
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

test("Fluent paint uses provider tokens without replacing utility radii", () => {
  const surfaces = styles.get("surfaces.css");
  const fields = styles.get("fields.css");
  const table = styles.get("table.css");
  for (const [css, names] of [
    [surfaces, ["nova-shadow-2xl", "font-weight-semibold"]],
    [fields, ["radius-xs", "duration-normal", "durationUltraFast", "ease-in", "ease-out"]],
    [table, ["borderRadiusMedium", "nova-shadow-sm", "stroke-thick", "text-sm--line-height"]],
    [overrides, ["borderRadiusCircular", "durationFaster", "curveLinear"]],
  ]) {
    for (const name of names) assert.ok(css.includes("var(--" + name + ")"), name);
  }
  assert.doesNotMatch(styles.get("feedback.css"), /\[data-slot=alert\]\s*\{[^}]*border-radius:/);
  assert.doesNotMatch(styles.get("feedback.css"), /border-radius:/);
  assert.doesNotMatch(surfaces, /\[data-slot=alert-dialog-content\][^{]*\{[^}]*border-radius:/);

  assert.match(fields, /width: 8px;\s*height: 8px/);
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
  assert.match(styles.get("actions.css"), /&\.hover\\:underline \{[^}]+--nova-pressed-text: var\(--foreground\)/);
  const link = utilityRules(overrides).get("fluent-link");
  assert.ok(link.nodes.some(node => node.prop === "text-decoration-line" && node.value === "underline"));
  assert.equal(link.nodes.find(node => node.selector?.includes(":active"))?.nodes[0].value, "var(--foreground)");
});

test("destructive actions use foreground ink on subtle surfaces", () => {
  const css = styles.get("actions.css");
  assert.ok(css.includes('[class~="data-[variant=destructive]:text-destructive"]'));
  assert.doesNotMatch(css, /--destructive: var\(--colorStatusDangerForeground/);
  assert.ok(css.includes("color: " + tokens.colorStatusDangerForeground2));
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

function checkGeometryAndColor(decl, file, where) {
  if (file !== "index.css") assert.doesNotMatch(decl.value, /#[\da-f]{3,8}\b|\b(?:rgb|hsl|oklch)a?\(/i, where);
  if (/^(padding|margin)$/.test(decl.prop)) assert.doesNotMatch(decl.value, /^var\(--space-x-[\w-]+\)$/, where);
}

const externalProperties = new Set([
  "--spacing-2", "--spacing-8", "--spacing-1_5", "--spacing-2_5",
  "--tw-leading", "--tw-ring-inset", "--tw-ring-offset-width", "--available-width", "--available-height", "--anchor-width",
]);
postcss.parse(tailwindTheme).walkDecls(/^--/, decl => externalProperties.add(decl.prop));

function checkThemeReferences(sheets) {
  const declared = new Set(externalProperties);
  const inlineFallbacks = new Set();
  const owners = new Map();
  const used = new Map();
  for (const [file, css] of sheets) {
    const root = postcss.parse(css, { from: file });
    function declare(name) {
      assert.ok(!providerProperties.has(name), file + " writes provider property " + name);
      assert.match(name, /^--(?:[a-z0-9-]+|nova-(?:[xy]|option-start)-[012]_5)$/, file + " invalid local property " + name);
      assert.doesNotMatch(name, /^--(?:fluent-|nova-(?:fallback-|f-|\d+$))/, file);
      if (name.startsWith("--nova-")) {
        const owner = owners.get(name);
        assert.ok(!owner || owner === file, file + " shadows " + name + " from " + owner);
        owners.set(name, file);
      }
      declared.add(name);
    }
    root.walkAtRules(/^property$/i, rule => declare(rule.params));
    root.walkDecls(decl => {
      const where = file + ":" + decl.source.start.line + " " + decl.prop;
      if (decl.prop.startsWith("--")) declare(decl.prop);
      if (file !== "fluent.generated.css") checkGeometryAndColor(decl, file, where);
      assert.doesNotMatch(decl.value, /\\/, where + " escaped value");
      // Match only the start so that nested var() calls are checked independently.
      for (const match of decl.value.matchAll(/\bvar\(\s*(--[\w-]+)?/gi)) {
        const name = match[1];
        assert.ok(name, where + " expected a variable name");
        if (decl.parent.name === "theme" && decl.parent.params.startsWith("inline") && decl.value.startsWith("var(" + name + ",", match.index)) {
          inlineFallbacks.add(name);
        }
        const expected = providerProperties.get(name);
        if (expected) assert.ok(decl.value.startsWith(expected, match.index), where + " expected " + expected);
        else used.set(name, where);
      }
    });
  }
  for (const [name, where] of used) assert.ok(declared.has(name), where + " unknown variable " + name);
  for (const [name, file] of owners) {
    if (file === "fluent.generated.css" && /^--nova-time-(in|out|(accordion|collapsible)-(up|down))$/.test(name)) {
      assert.ok(styles.get(file).includes("--value(--nova-time-*)"));
      continue;
    }
    if (name === "--nova-time" && file === "fluent.generated.css") {
      assert.ok(styles.get(file).includes("@apply duration-(--nova-time)"));
      continue;
    }
    if (file === "fluent.generated.css" && /^--nova-(?:[xy]-[0-8](_5)?|unit-px)$/.test(name)) {
      const prefix = name.slice(0, name.lastIndexOf("-") + 1);
      assert.ok(styles.get(file).includes(prefix + "*"), "Unused --value() mapping " + name);
      continue;
    }
    if (["--nova-addon-2", "--nova-option-start-1_5", "--nova-option-end-8"].includes(name)) {
      assert.ok(styles.get(file).includes("--value(" + name.slice(0, name.lastIndexOf("-")) + "-*)"));
      continue;
    }
    assert.ok(used.has(name), file + " unused variable " + name);
    // Space and elevation use local utility state, independent of provider aliases.
    if (file === "fluent.generated.css" && !/^--nova-(elevation|tint|space-[xy](-reverse)?)$/.test(name)) {
      assert.ok(inlineFallbacks.has(name), file + " unexpected component alias " + name);
    }
  }
}

test("theme references preserve native names and fallbacks even inside other functions", () => {
  const check = css => checkThemeReferences([["sample.css", css]]);
  check(`/* var(--unknown) */ a {
    border: 1px solid var(--colorNeutralStroke1);
    z-index: var(--local-layer, var(--zIndexPopup, 2000));
    --local-layer: 100;
    width: calc(2 * var(--spacing));
  }`);
  for (const value of [
    "var(--colorBrandbackground)", "var(--shadow5)", "var(--nova-typo)", "var(--fluent-shadow4)",
    "var(--tw-leading, var(--colorBrandBackground, red))", "var(--zIndexPopup)", "var(--zIndexPopup, 1000)",
  ]) assert.throws(() => check("a { color: " + value + " }"), /sample.css:1 color (unknown variable|expected)/, value);
  for (const name of ["--colorBrandBackground", "--shadow4", "--zIndexPopup"]) {
    assert.throws(() => check("a { " + name + ": initial }"), /writes provider property/);
    assert.throws(() => check("@property " + name + " {}"), /writes provider property/);
  }
  assert.throws(() => check("a { --colorBrandbackground: red; color: var(--colorBrandbackground) }"), /local property/);
  assert.throws(() => check(String.raw`a { --colorBrandBackgroun\64: red }`), /local property/);
  assert.throws(() => check(String.raw`a { z-index: v\61r(--zIndexPopup, 4) }`), /escaped/);
  assert.throws(() => checkThemeReferences([
    ["fluent.generated.css", "a { --nova-link: var(--colorBrandForegroundLink) }"],
    ["sample.css", "b { color: var(--nova-link) }"],
  ]), /component alias/);
  assert.throws(() => check("a { color: #888 }"), /sample.css:1 color/);
  assert.throws(() => check("a { --nova-orphan: red }"), /unused variable/);
  assert.throws(() => checkThemeReferences([
    ["fluent.generated.css", "a { --nova-shadow-sm: var(--shadow4) }"],
    ["sample.css", "b { --nova-shadow-sm: none }"],
  ]), /shadows --nova-shadow-sm/);
});

test("theme CSS reads exact Fluent references and resolves local variables", () => {
  checkThemeReferences(styles);
});

function checkAppReferences(source, file) {
  const privateName = source.match(/--nova-[\w-]+/);
  assert.ok(!privateName, file + " consumes " + privateName?.[0]);
  assert.doesNotMatch(source, /--fluent-[\w-]+/, file + " uses a retired alias");
  for (const [name] of source.matchAll(/--[a-z]+[A-Z][\w-]*/g)) {
    assert.ok(providerProperties.has(name), file + " unknown Fluent property " + name);
  }
  if (!file.endsWith(".css") || file.startsWith("demos/upstream/")) return;
  postcss.parse(source, { from: file }).walkDecls(decl => {
    const where = file + ":" + decl.source.start.line + " " + decl.prop;
    checkGeometryAndColor(decl, file, where);
  });
}

test("app examples can read native tokens but cannot rely on private implementation names", async () => {
  checkAppReferences("a { color: var(--colorBrandForeground1) }", "valid.css");
  for (const source of ["a { --nova-42: red }", 'className="text-(--nova-link)"', "var(--a, var(--nova-f-42))"]) {
    assert.throws(() => checkAppReferences(source, "bad.tsx"), /bad.tsx consumes --nova-/);
  }
  for (const bad of [
    "color: var(--colorBrandbackground)", "color: var(--fluent-colorBrandBackground)",
    "color: #888", "padding: var(--space-x-md)",
  ]) assert.throws(() => checkAppReferences("a { " + bad + " }", "bad.css"), /bad.css/);
  const dir = new URL("../../playground/src/", import.meta.url);
  for (const file of await readdir(dir, { recursive: true })) {
    if (!/\.(?:css|tsx?)$/.test(file)) continue;
    checkAppReferences(await readFile(new URL(file, dir), "utf8"), file);
  }
});

test("Nova owns the default popover surface on toasts and alert dialogs", () => {
  const rules = postcss.parse(overrides);
  for (const slot of ["toast", "alert-dialog-content"]) {
    const receiver = `[data-slot=${slot}]`;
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

test("the scope works without a scan and native extensions belong to the generator", async () => {
  const { compile } = await import("tailwindcss");
  const compiler = await compile([tailwindTheme, ...styles.values(), "@tailwind utilities;"].join("\n"));
  const core = compiler.build([]);
  for (const slot of ["tooltip-content", "table-head", "context-menu-content"]) {
    assert.ok(core.split("}").some(rule => rule.includes(".fluent:where(.fluent) :where(") &&
      rule.includes(slot) && /(?:block-size|min-inline-size|max-inline-size):/.test(rule)), slot);
  }
  for (const [file, css] of styles) {
    postcss.parse(css).walkAtRules("utility", rule => {
      if (rule.params === "fluent") {
        for (const child of rule.nodes) {
          assert.equal(child.type, "rule", file);
          assert.ok(child.selector.startsWith("&:where(.fluent) :where("), child.selector);
        }
      } else if (["actions.css", "fields.css"].includes(file) && /^p[lr]-\*$/.test(rule.params)) {
        assert.match(rule.toString(), /--value\(--nova-(?:addon|option-(?:start|end))-\*\)/);
      } else if (file !== "fluent.generated.css") {
        assert.match(rule.params, /^fluent-/, file + " extends " + rule.params);
      }
    });
  }
});

test("native extensions cover only the approved families and leave structural scans unchanged", async () => {
  const { compile } = await import("tailwindcss");
  const source = styles.get("fluent.generated.css");
  for (const sheet of styles.values()) assert.doesNotMatch(sheet, /--tw-(?:sort|space-[xy]-reverse)/);
  assert.doesNotMatch(source, /@(?:custom-)?variant nova-ui\b/);
  const families = ["p", "m", "-m"].flatMap(prefix =>
    ["", "x", "y", "t", "b", "l", "r", "s", "e", "bs", "be"].map(axis => prefix + axis + "-*"));
  families.push("gap-*", "gap-x-*", "gap-y-*", "space-x-*", "space-y-*",
    "-space-x-*", "-space-y-*", "space-x-reverse", "space-y-reverse");
  families.push("shadow-*", "animate-*");
  const stripped = postcss.parse(source);
  const found = [];
  stripped.walkAtRules("utility", rule => {
    if (rule.params.startsWith("fluent-")) return;
    found.push(rule.params);
    assert.doesNotMatch(rule.toString(), /--tw-/);
    rule.remove();
  });
  assert.deepEqual(found.sort(), families.sort());
  const build = async (css, names) => (await compile(tailwindTheme + css + ";\n@tailwind utilities;")).build(names);
  const structural = "w-3 h-3 size-3 min-w-3 min-h-3 max-w-3 max-h-3 top-3 bottom-3 left-3 right-3 inset-3 translate-x-3 leading-3".split(" ");
  for (const names of [[], structural, ["p-7", "mx-auto", "gap-[7px]", "py-px", "p-0", "p-[13px]"]]) {
    assert.equal(await build(source, names), await build(stripped.toString(), names));
  }
  for (const [step, name] of [[0.5, "2xs"], [1, "xs"], [1.5, "sm-nudge"], [2, "sm"], [2.5, "md-nudge"],
    [3, "md"], [4, "lg"], [5, "xl"], [6, "2xl"], [8, "3xl"]]) {
    const css = await build(source, ["p-" + step, "gap-" + step, "-m-" + step, "space-x-" + step, "-space-y-" + step]);
    for (const axis of ["x", "y"]) {
      assert.ok(css.includes("var(--space-" + axis + "-" + name + ")"), String(step));
      assert.ok(css.includes("--nova-space-" + axis + ":"));
    }
    assert.ok(css.includes("@scope"));
  }
});

test("an explicit numeric theme token takes precedence over both Fluent axes", async () => {
  const { compile } = await import("tailwindcss");
  const compiler = await compile([tailwindTheme, ...styles.values(),
    "@theme { --spacing-3: 17px; }", "@tailwind utilities;"].join("\n"));
  const css = compiler.build(["p-3", "-m-3", "gap-3", "space-x-3", "space-y-3", "w-3"]);
  const seen = new Set();
  postcss.parse(css).walkDecls(/^(padding|margin|gap|--nova-space-[xy]|width)$/, decl => {
    if (!decl.value.includes("var(--spacing-3)") && !/var\(--nova-[xy]-3[,)]/.test(decl.value)) return;
    assert.ok(decl.value.includes("var(--spacing-3)"), decl.toString());
    seen.add(decl.prop);
  });
  assert.deepEqual(seen, new Set(["padding", "margin", "gap", "--nova-space-x", "--nova-space-y", "width"]));
});

test("property-specific tokens win over the shared scale at mapped steps", async () => {
  const { compile } = await import("tailwindcss");
  const compiler = await compile([tailwindTheme, ...styles.values(), `@theme {
    --spacing-3: 17px;
    --padding-3: 3px;
    --margin-3: 5px;
    --gap-3: 7px;
    --space-3: 11px;
  }`, "@tailwind utilities;"].join("\n"));
  const css = compiler.build(["p-3", "ps-3", "-m-3", "my-3", "gap-3", "gap-y-3", "space-x-3", "w-3"]);
  const rules = postcss.parse(css);
  for (const [family, props] of Object.entries({
    padding: ["padding", "padding-inline-start"], margin: ["margin", "margin-block"],
    gap: ["gap", "row-gap"], space: ["--nova-space-x"], spacing: ["width"],
  })) {
    for (const prop of props) {
      const values = [];
      rules.walkDecls(prop, decl => {
        if (/var\(--[\w-]+-3[,)]/.test(decl.value)) values.push(decl.value);
      });
      assert.ok(values.length && values.every(value => value.includes(`var(--${family}-3)`)), prop + " " + values);
    }
  }
});
