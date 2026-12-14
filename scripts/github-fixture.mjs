// Loaded only by the shadcn subprocess. Exercise the real GitHub source reader
// with local file contents and reject unexpected network access.
import { readFile } from "node:fs/promises";

const root = new URL("../", import.meta.url);
const prefix = `https://raw.githubusercontent.com/apvee/shadcn-ui-fluent/${"a".repeat(40)}/`;
globalThis.fetch = async (input) => {
  const url = new URL(input);
  if (url.href.startsWith(prefix)) {
    return new Response(await readFile(new URL(url.href.slice(prefix.length), root)));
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
