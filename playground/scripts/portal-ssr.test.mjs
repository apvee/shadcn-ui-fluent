import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { createElement } from "react";
import { renderToString } from "react-dom/server";
import { createServer } from "vite";
import { FluentDocumentProvider } from "@apvee/shadcn-ui-fluent/document";
import { webDarkTheme } from "@fluentui/react-components";

test("the documented Next.js dialog keeps the trigger in the server HTML", async t => {
  const guides = await Promise.all(["README.md", "theme/README.md"].map(path =>
    readFile(new URL("../../" + path, import.meta.url), "utf8")));
  const snippets = guides.map(text => text.split("// src/ProjectDialog.tsx\n")[1]?.split("\n```")[0]);
  assert.ok(snippets[0], "ProjectDialog");
  assert.equal(snippets[0], snippets[1]);
  const example = "/src/ProjectDialog.tsx";
  const server = await createServer({
    cacheDir: "node_modules/.vite-ssr-test",
    server: { middlewareMode: true, ws: false, watch: null },
    optimizeDeps: { noDiscovery: true },
    plugins: [{
      name: "readme-examples",
      enforce: "pre",
      resolveId(id) { if (id === example) return id; },
      load(id) { if (id === example) return snippets[0]; },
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
