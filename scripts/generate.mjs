import assert from "node:assert/strict";
import { readFile, writeFile } from "node:fs/promises";
import postcss from "postcss";
import { themeAliases } from "../theme/scripts/tailwind.ts";

const root = new URL("../", import.meta.url);
const source = "theme";
const destination = "styles/shadcn-ui-fluent";
const entry = "tailwind.css";
const read = (file) => readFile(new URL(file, root), "utf8");

// Collect only files reachable from the package entry point.
const cssFiles = new Set();
async function collect(file) {
  if (cssFiles.has(file)) return;
  cssFiles.add(file);
  const css = postcss.parse(await read(`${source}/css/${file}`));
  for (const node of css.nodes) {
    if (node.type !== "atrule") continue;
    if (node.name === "import") {
      const match = /^"\.\/([\w.-]+\.css)"$/.exec(node.params);
      assert.ok(match, `Review unsupported theme import: ${node.params}`);
      await collect(match[1]);
    }
  }
}

await collect(entry);
const files = [
  ...Array.from(cssFiles, (file) => `${source}/css/${file}`),
  `${source}/LICENSE.fluentui.txt`,
  `${source}/LICENSE.shadcn.md`,
  "LICENSE",
].map((path) => ({
  type: "registry:file",
  path,
  target: `~/${destination}/${path.split("/").at(-1)}`,
}));

// shadcn resolves ~/ targets from the project root, but inserts imports
// literally into the stylesheet configured in components.json.
function item(name, stylesheets, prefix) {
  return {
    name,
    type: "registry:theme",
    title: `Fluent Design for Base Nova (${stylesheets})`,
    description: `Tailwind CSS 4. Replaces matching @theme inline aliases in ${stylesheets}.`,
    files,
    cssVars: { theme: themeAliases },
    css: { [`@import "${prefix}${destination}/${entry}"`]: {} },
    docs: 'Use class="fluent" on the document root or class="fluent dark" for dark mode. For an inner section use class="fluent font-sans". Remove only fluent to restore Nova on an independent root without changing the mode. Check customized aliases and keep a single double-quoted theme import when reinstalling.',
  };
}

const registry = {
  $schema: "https://ui.shadcn.com/schema/registry.json",
  name: "shadcn-ui-fluent",
  homepage: "https://github.com/apvee/shadcn-ui-fluent",
  items: [
    item("theme", "src/index.css or app/globals.css", "../"),
    item("theme-src-app", "src/app/globals.css", "../../"),
  ],
};
const output = JSON.stringify(registry, null, 2) + "\n";
if (process.argv.includes("--check")) {
  assert.ok(await read("registry.json") === output, "Run pnpm build:registry");
} else {
  await writeFile(new URL("registry.json", root), output);
}
