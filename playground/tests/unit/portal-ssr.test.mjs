import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { createElement } from "react";
import { renderToString } from "react-dom/server";
import { createServer } from "vite";
import { FluentDocumentProvider } from "@apvee/shadcn-ui-fluent/document";
import { webDarkTheme } from "@fluentui/react-components";

test("the documented Next.js dialog keeps the trigger in the server HTML", async t => {
  const guide = await readFile(new URL("../../../README.md", import.meta.url), "utf8");
  const snippet = guide.split("// src/ProjectDialog.tsx\n")[1]?.split("\n```")[0];
  assert.ok(snippet, "ProjectDialog");
  const example = "/src/ProjectDialog.tsx";
  const server = await createServer({
    cacheDir: "node_modules/.vite-ssr-test",
    server: { middlewareMode: true, ws: false, watch: null },
    optimizeDeps: { noDiscovery: true },
    plugins: [{
      name: "readme-examples",
      enforce: "pre",
      resolveId(id) { if (id === example) return id; },
      load(id) { if (id === example) return snippet; },
    }],
  });
  t.after(() => server.close());
  const { ProjectDialog } = await server.ssrLoadModule(example);
  const html = renderToString(createElement(FluentDocumentProvider, { theme: webDarkTheme },
    createElement(ProjectDialog)));
  assert.match(html, /class="[^"]*\bfluent dark\b/);
  assert.ok(html.includes("--colorBrandBackground: " + webDarkTheme.colorBrandBackground));
  assert.match(html, /<button[^>]*>Open project<\/button>/);
  assert.doesNotMatch(html, /role="dialog"/);
});
