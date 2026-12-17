import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { createElement } from "react";
import { renderToString } from "react-dom/server";
import { createServer } from "vite";

test("the documented Next.js dialog keeps the trigger in the server HTML", async t => {
  const guides = await Promise.all(["README.md", "theme/README.md"].map(path =>
    readFile(new URL("../../" + path, import.meta.url), "utf8")));
  const examples = new Map();
  for (const name of ["PortalBoundary", "ProjectDialog"]) {
    const snippets = guides.map(text => text.split("// src/" + name + ".tsx\n")[1]?.split("\n```")[0]);
    assert.ok(snippets[0], name);
    assert.equal(snippets[0], snippets[1], name);
    examples.set("/src/" + name + ".tsx", snippets[0]);
  }
  const server = await createServer({
    cacheDir: "node_modules/.vite-ssr-test",
    server: { middlewareMode: true, ws: false, watch: null },
    optimizeDeps: { noDiscovery: true },
    plugins: [{
      name: "readme-examples",
      enforce: "pre",
      resolveId(id) {
        if (id === "./PortalBoundary") return "/src/PortalBoundary.tsx";
        if (examples.has(id)) return id;
      },
      load(id) { return examples.get(id); },
    }],
  });
  t.after(() => server.close());
  const { ProjectDialog } = await server.ssrLoadModule("/src/ProjectDialog.tsx");
  const html = renderToString(createElement(ProjectDialog));
  assert.match(html, /<button[^>]*>Open project<\/button>/);
  assert.doesNotMatch(html, /role="dialog"/);
});
