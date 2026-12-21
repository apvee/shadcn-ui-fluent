import assert from "node:assert/strict";
import { readFile, rm, writeFile } from "node:fs/promises";
import postcss from "postcss";
import { format } from "prettier";
import { css } from "../theme/scripts/theme/nova.ts";

const licenses = ["theme/LICENSE.fluentui.txt", "theme/LICENSE.shadcn.md", "LICENSE"].map(path => ({
  type: "registry:file", path, target: `~/styles/shadcn-ui-fluent/${path.split("/").at(-1)}`,
}));
const providers = ["FluentDocumentProvider.tsx", "FluentSectionProvider.tsx", "theme-mode.ts", "radius-tokens.ts"].map(name => ({
  type: "registry:file", path: `theme/src/${name}`, target: `@components/fluent/${name}`,
}));

// shadcn 4.24 merges by exact selector text. An empty comment inside a
// compound keeps Prettier from reflowing width-sensitive selectors.
for (const [layer, rules] of Object.entries(css)) {
  if (!layer.startsWith("@")) continue;
  const selectors = Object.keys(rules).filter(key => typeof rules[key] === "object");
  const sample = layer + "{" + selectors.map(selector => selector + "{color:red}").join("\n") + "}";
  const formatted = async printWidth =>
    postcss.parse(await format(sample, { parser: "css", printWidth })).first.nodes.map(rule => rule.selector);
  const normal = await formatted(80);
  const wide = await formatted(120);
  css[layer] = Object.fromEntries(Object.entries(rules).map(([key, value]) => {
    const index = selectors.indexOf(key);
    if (index === -1) return [key, value];
    const selector = normal[index] === wide[index] ? normal[index]
      : key.replace(/:is\(|[\w)\]](?=[:.\[])/, "$&/**/");
    return [selector, rules[key]];
  }));
}

const registry = {
  $schema: "https://ui.shadcn.com/schema/registry.json",
  name: "shadcn-ui-fluent",
  homepage: "https://github.com/apvee/shadcn-ui-fluent",
  items: [{
    name: "fluent",
    type: "registry:theme",
    title: "Nova Fluent",
    description: "Microsoft Fluent themes for stock Base Nova components and Tailwind CSS 4.",
    dependencies: ["@fluentui/react-components", "@base-ui/react"],
    files: [...licenses, ...providers],
    css,
    docs: "Keep your Base Nova semantic aliases and theme manager. Import FluentDocumentProvider or FluentSectionProvider from the fluent folder under your components alias (for example, @/components/fluent/FluentDocumentProvider). Pass theme={webLightTheme} from @fluentui/react-components. With an existing FluentProvider, apply className=\"fluent\" and spread SHADCN_FLUENT_RADIUS_TOKENS from radius-tokens.ts last into the theme. Check existing dependencies against Base UI 1.9.x, Fluent UI ^9.75.3 and React 19.",
  }],
};
const output = JSON.stringify(registry, null, 2) + "\n";
const file = new URL("../registry.json", import.meta.url);
if (process.argv.includes("--check")) {
  assert.equal(await readFile(file, "utf8") === output, true, "Run pnpm build:registry");
} else {
  await writeFile(file, output);
  for (const name of ["theme", "theme-src-app"]) {
    await rm(new URL(`../dist/registry/${name}.json`, import.meta.url), { force: true });
  }
}
