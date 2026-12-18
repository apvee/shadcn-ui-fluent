import assert from "node:assert/strict";
import { readFile, writeFile } from "node:fs/promises";
import postcss from "postcss";
import { themeAliases } from "../theme/scripts/tailwind.ts";

const root = new URL("../", import.meta.url);
const source = "theme";
const destination = "styles/shadcn-ui-fluent";
const entry = "tailwind.css";
const read = (file) => readFile(new URL(file, root), "utf8");

// The entry lists all sheets in cascade order. Nested imports are unsupported.
const cssFiles = [entry];
for (const node of postcss.parse(await read(`${source}/css/${entry}`)).nodes) {
  if (node.type === "comment") continue;
  const match = node.type === "atrule" && node.name === "import" && /^"\.\/([\w.-]+\.css)"$/.exec(node.params);
  assert.ok(match && !cssFiles.includes(match[1]), `Invalid or duplicate theme import: ${node}`);
  cssFiles.push(match[1]);
}

const styles = [
  ...cssFiles.map(file => `${source}/css/${file}`),
  `${source}/LICENSE.fluentui.txt`,
  `${source}/LICENSE.shadcn.md`,
  "LICENSE",
].map((path) => ({
  type: "registry:file",
  path,
  target: `~/${destination}/${path.split("/").at(-1)}`,
}));

// Resolve React files through the app's components alias. CSS imports remain
// relative to the configured stylesheet and point to the project-root assets.
const providers = ["FluentDocumentProvider.tsx", "FluentSectionProvider.tsx", "theme-mode.ts", "radius-tokens.ts"].map(name => ({
  type: "registry:file",
  path: `${source}/src/${name}`,
  target: `@components/fluent/${name}`,
}));

function item(name, stylesheets, prefix) {
  return {
    name,
    type: "registry:theme",
    title: `Fluent Design for Base Nova (${stylesheets})`,
    description: `Tailwind CSS 4. Replaces matching @theme inline aliases in ${stylesheets}.`,
    dependencies: ["@fluentui/react-components", "@base-ui/react"],
    files: [...styles, ...providers],
    cssVars: { theme: themeAliases },
    css: { [`@import "${prefix}${destination}/${entry}"`]: {} },
    docs: 'Import FluentDocumentProvider or FluentSectionProvider from the fluent folder under your components alias (for example, @/components/fluent/FluentDocumentProvider). When upgrading from a previous layout, update imports and review any provider files left in styles/shadcn-ui-fluent. Mount one around your app with theme={webLightTheme} from @fluentui/react-components. To reuse your existing FluentProvider, import SHADCN_FLUENT_RADIUS_TOKENS from the same fluent folder (radius-tokens.ts) and spread it last into your theme. Keep your own theme manager. Check existing dependencies against Base UI 1.9.x, Fluent UI ^9.75.3 and React 18.3.1 or 19 before use. Check customized aliases and keep one double-quoted theme import when reinstalling.',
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
