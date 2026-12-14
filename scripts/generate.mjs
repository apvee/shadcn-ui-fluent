import assert from "node:assert/strict";
import { readFile, writeFile } from "node:fs/promises";
import postcss from "postcss";

const root = new URL("../", import.meta.url);
const source = "theme";
const destination = "styles/shadcn-ui-fluent";
const entry = "tailwind.css";
const read = (file) => readFile(new URL(file, root), "utf8");

// The package defines the import graph and the aliases. Never promote scoped
// Fluent values or ordinary @theme defaults into the host's @theme inline.
const cssFiles = new Set();
const theme = {};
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
    if (node.name === "theme" && node.params === "inline") {
      node.walkDecls(/^--/, ({ prop, value }) => {
        const key = prop.slice(2);
        assert.ok(!Object.hasOwn(theme, key), `Duplicate theme alias: ${prop}`);
        theme[key] = value;
      });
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
    title: `Fluent UI 9 for Base Nova (${stylesheets})`,
    description: `Tailwind CSS 4. Replaces matching @theme inline aliases in ${stylesheets}.`,
    files,
    cssVars: { theme },
    css: { [`@import "${prefix}${destination}/${entry}"`]: {} },
    docs: 'Activate with data-skin="fluent" on the theme root. For dark mode add class="dark" to the same element. Review your stylesheet diff for customized aliases.',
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
