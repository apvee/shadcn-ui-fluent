// Loaded only by the shadcn subprocess. Exercise the real GitHub source reader
// with local file contents and reject unexpected network access.
import { readFile, realpath } from "node:fs/promises";

import { join } from "node:path";
const root = await realpath(process.env.FLUENT_FIXTURE_ROOT ?? new URL("../", import.meta.url));
const revision = process.env.FLUENT_FIXTURE_REVISION ?? "a".repeat(40);
const { items } = JSON.parse(await readFile(join(root, "registry.json"), "utf8"));
const paths = new Set(["registry.json", ...items.flatMap(item => item.files.map(file => file.path))]);
const prefix = `https://raw.githubusercontent.com/apvee/shadcn-ui-fluent/${revision}/`;
const fetch = globalThis.fetch;
globalThis.fetch = async (input) => {
  const url = new URL(input);
  if (url.hostname === "127.0.0.1" && url.href === process.env.FLUENT_FIXTURE_URL) {
    return fetch(url, { redirect: "error" });
  }
  if (url.href.startsWith(prefix)) {
    const path = url.href.slice(prefix.length);
    if (paths.has(path) && /^(?:registry\.json|LICENSE|theme\/(?:css\/[\w.-]+\.css|src\/[\w.-]+\.tsx?|LICENSE\.[\w.-]+))$/.test(path)) {
      const file = join(root, path);
      if (await realpath(file) === file) return new Response(await readFile(file));
    }
  }
  if (url.href === "https://ui.shadcn.com/r/colors/neutral.json") {
    // The CLI requests the base palette even when copying untransformed CSS.
    return Response.json({
      inlineColors: { light: {}, dark: {} }, cssVars: {},
      inlineColorsTemplate: "", cssVarsTemplate: "",
    });
  }
  throw new Error(`Unexpected registry request: ${url.href}`);
};
