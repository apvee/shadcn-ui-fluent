import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { cp, mkdir, readFile, readdir, realpath, symlink, writeFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { basename, dirname, join, relative } from "node:path";
import { brotliCompressSync, gzipSync } from "node:zlib";
import postcss from "postcss";
import { workspace } from "./consumer-install.mjs";
import { native, optional, scans, utilityCases } from "./consumer-utilities.mjs";

const playground = join(workspace, "playground");
const require = createRequire(join(playground, "package.json"));
export const { build } = require("vite");
export const playwright = require("playwright");
const tailwindcss = require("@tailwindcss/vite").default;
const read = file => readFile(file, "utf8");
const examples = ["button-rounded", "alert-colors", "chart-example-legend"];
export const sha256 = value => createHash("sha256").update(value).digest("hex");
const contract = JSON.parse(await read(join(workspace, "scripts/fixtures/fluent-contract.json")));
const fixed = Object.keys(contract.inline).map(name => name.replace(/^color-/, "bg-").replace(/^radius-/, "rounded-"));
const spaces = ["2xs", "xs", "sm-nudge", "sm", "md-nudge", "md", "lg", "xl", "2xl", "3xl"];
const scales = [
  ...spaces.flatMap(size => [`px-(--space-x-${size})`, `py-(--space-y-${size})`]),
  "duration-(--duration-fast)", "duration-(--duration-normal)", "duration-(--duration-slow)",
  "border-(length:--stroke-thin)", "border-(length:--stroke-thick)",
];
const recipes = `dark:underline border border-border border-input text-foreground text-card-foreground
  transition-colors motion-reduce:transition-none text-lg text-[40px] underline bg-amber-50 bg-amber-950
  in-[.fluent]:border-(color:--fluent-colorNeutralStroke2) in-[.fluent]:text-(color:--fluent-colorNeutralForeground2)
  in-[.fluent]:placeholder:text-(color:--fluent-colorNeutralForeground4) in-[.fluent]:text-(length:--fluent-fontSizeBase500)
  in-[.fluent]:[stroke-width:var(--fluent-strokeWidthThin)] in-[.fluent]:rounded-(--fluent-borderRadius5XLarge)
  in-[.fluent]:shadow-(--fluent-shadow8Brand) in-[.fluent]:duration-(--fluent-durationGentle)
  in-[.fluent]:ease-(--fluent-curveLinear)`;

export async function prepareApp(app) {
  const { root } = app;
  const deps = require("./package.json").dependencies;
  for (const name of [...Object.keys(deps), "shadcn"]) {
    if (name.startsWith("@apvee/")) continue;
    const dest = join(root, "node_modules", name);
    await mkdir(dirname(dest), { recursive: true });
    await symlink(await realpath(join(playground, "node_modules", name)), dest, "dir");
  }
  const sources = ["components/ui", "examples", "recipes.tsx", "choices.tsx"];
  const files = Object.keys(contract.manifest.hashes).filter(name => name.startsWith("src/components/ui/"));
  assert.equal(files.length, 64);
  for (const path of files) {
    const dest = join(root, path.slice(4));
    await cp(join(playground, path), dest);
    assert.equal(sha256(await readFile(dest)), contract.manifest.hashes[path]);
  }
  await cp(join(playground, "src/lib/utils.ts"), join(root, "lib/utils.ts"));
  for (const name of examples) {
    const path = join(playground, "src/demos/audit-upstream", name + ".tsx");
    await cp(path, join(root, "examples", name + ".tsx"));
  }
  assert.equal(new Set([...fixed, ...scales]).size, 78);
  await writeFile(join(root, "recipes.tsx"), [...fixed, ...scales, recipes].join(" "));
  const directives = sources.map(path => `@source "${relative(dirname(app.entry), join(root, path))}";`);
  await writeFile(app.entry, [await read(app.entry), ...directives].join("\n"));
  app.sheets = {};
  const dir = dirname(app.resolvedTheme);
  const css = await read(app.resolvedTheme);
  const imports = postcss.parse(css).nodes.filter(node => node.name === "import").map(node => JSON.parse(node.params));
  assert.equal(new Set(imports).size, 9);
  for (const file of ["tailwind.css", ...imports]) {
    const path = join(dir, file);
    assert.equal(dirname(path), dir);
    assert.equal(await realpath(path), path);
    assert.ok(path.startsWith(root + "/"));
    app.sheets[path] = await read(path);
    if (!app.prior) assert.ok(app.sheets[path] === await read(join(workspace, "theme/css", file)), file);
  }
  assert.equal((await readdir(dir)).filter(name => name.endsWith(".css")).length, 10);
}

// Freeze the pre-catalog graph independently of Git history. The digest covers
// declarations, nested selectors and order while ignoring comments and indentation.
export function graphDigest(ast) {
  function serialize(node) {
    if (node.type === "decl") return [node.prop, node.value, !!node.important];
    return [node.type, node.name, node.params, node.selector?.replace(/\s+/g, " "),
      node.nodes?.filter(child => child.type !== "comment").map(serialize)];
  }
  return sha256(JSON.stringify(serialize(ast)));
}

async function controlGraph(sheets, scan) {
  const snapshot = JSON.parse(await read(new URL("./consumer-core.json", import.meta.url)));
  const removed = [];
  for (const [file, source] of Object.entries(sheets)) {
    const ast = postcss.parse(source);
    ast.walkAtRules("utility", rule => {
      if (utilityCases.some(item => item.name === rule.params)) {
        removed.push(rule.params);
        rule.remove();
      }
    });
    if (scan === "control/core") {
      // Reconstruct the frozen table selectors only in the historical control.
      if (basename(file) === "table.css") ast.walkRules(rule => {
        if (rule.selector === '&:where(:has(table [aria-expanded="true"]))') rule.remove();
        if (rule.selector.startsWith('&:has([aria-expanded="true"]):where(')) {
          rule.selector = '&:has([aria-expanded="true"])';
        }
        if (rule.selector === "&:where(.text-left)") rule.selector = "&:dir(rtl):where(.text-left)";
      });
      // Restore the two retired private roles and the pressed-link paint
      // predating the contrast correction. Never use these in release CSS.
      ast.walkDecls(decl => {
        if (decl.prop === "--nova-duration-faster") {
          decl.cloneAfter({ prop: "--nova-duration-slower", value: "var(--fluent-durationSlower)" });
        }
        if (decl.prop === "--nova-link-hover") {
          decl.cloneAfter({ prop: "--nova-link-pressed", value: "var(--fluent-colorBrandForegroundLinkPressed)" });
        }
        if (decl.value === "var(--foreground)" && (
          (decl.prop === "--nova-action-pressed-text" && decl.parent.selector.includes("underline")) ||
          (decl.prop === "color" && decl.parent.selector === "&:active" && decl.parent.parent.selector?.includes("field-description"))
        )) decl.value = "var(--nova-link-pressed)";
      });
      assert.equal(graphDigest(ast), snapshot[basename(file)], file);
    }
    await writeFile(file, ast.toString());
  }
  assert.deepEqual(removed.sort(), utilityCases.map(item => item.name).sort());
}

export function checkCoreDelta(core, empty) {
  // Only accept the reviewed nested-row changes and removal of Lightning CSS's
  // language approximation for :dir(rtl). Compare every other byte as before.
  const row = ".fluent [data-slot=table-body]>[data-slot=table-row]";
  const expanded = "[aria-expanded=true]";
  const nested = `:has(table ${expanded})`;
  const active = `${row}:has(${expanded})`;
  const triggers = [0, 1, 2].map(depth => `>*>${":not(table)>".repeat(depth)}${expanded}`).join(",");
  const normalized = core
    .replace(`${row}:hover{`, `${row}:where(${nested}){background-color:#0000}${row}:hover{`)
    .replace(`${active}{`, `:is(${active}:where(:not(${nested})),${row}:has(${triggers})){`)
    .replace(/(\.fluent \[data-slot=table-head\]):is\((?::lang\([a-z]+\),?)+\):where\(\.text-left\)/, "$1:where(.text-left)")
    .replace("--nova-duration-slower:var(--fluent-durationSlower);", "")
    .replace("--nova-link-pressed:var(--fluent-colorBrandForegroundLinkPressed);", "")
    .replaceAll("var(--nova-link-pressed)", "var(--foreground)");
  assert.equal(sha256(normalized), sha256(empty), "Unexplained cost at zero optional usage");
}

export async function checkPrefixes(app) {
  const { compile } = require("tailwindcss");
  const source = Object.entries(app.sheets).filter(([file]) => file !== app.resolvedTheme).map(([, css]) => css);
  const compiler = await compile(["@theme { --breakpoint-sm: 40rem; --breakpoint-md: 48rem; --breakpoint-lg: 64rem; }", ...source, "@tailwind utilities;"].join("\n"));
  const css = compiler.build([...native, ...optional].map(name => "md:" + name));
  const found = new Set();
  postcss.parse(css).walkRules(rule => {
    const name = rule.selector.match(/\.md\\:(fluent-[\w-]+)/)?.[1];
    if (!name) return;
    assert.ok(rule.selector.includes(":where(.fluent)"), rule.selector);
    assert.ok(rule.nodes.some(node => node.type === "decl"), name);
    found.add(name);
  });
  assert.deepEqual(found, new Set(optional));
}

export async function compileConsumer(app, scan) {
  const { root, entry, resolvedTheme, sheets } = app;
  await writeFile(join(root, "choices.tsx"), scans[scan].source);
  const control = scan.startsWith("control/");
  let result;
  const watched = new Set();
  const plugins = tailwindcss();
  // Tailwind resolves CSS imports itself. Observe its dependency notifications,
  // since Vite's output only names the final flattened entry.
  const transform = plugins.find(plugin => plugin.apply === "build").transform;
  const handler = transform.handler;
  transform.handler = function (...args) {
    const context = Object.create(this);
    context.addWatchFile = path => {
      watched.add(path);
      this.addWatchFile(path);
    };
    return handler.apply(context, args);
  };
  try {
    if (control) await controlGraph(sheets, scan);
    result = await build({
      root, configFile: false, logLevel: "error", publicDir: false,
      plugins,
      build: { write: false, rolldownOptions: { input: entry } },
    });
  } finally {
    if (control) for (const [file, css] of Object.entries(sheets)) await writeFile(file, css);
  }
  for (const file of Object.keys(sheets)) assert.ok(watched.has(file), `Missing installed CSS dependency: ${file}`);
  for (const path of watched) assert.ok(!path.startsWith(join(workspace, "theme/")), path);
  const files = result.output.filter(file => file.fileName.endsWith(".css"));
  assert.equal(files.length, 1);
  const css = files[0].source;
  const names = new Set();
  postcss.parse(css).walkRules(rule => {
    for (const match of rule.selector.matchAll(/(?<!\\)\.(fluent-[\w-]+)/g)) names.add(match[1]);
  });
  const resources = Object.fromEntries(result.output.filter(file => file.fileName.endsWith(".woff2")).map(file => ["/" + file.fileName, Buffer.from(file.source)]));
  return { css, resources, selectors: [...names].sort(), minified: Buffer.byteLength(css), gzip: gzipSync(css).length,
    brotli: brotliCompressSync(css).length, resolvedTheme };
}
