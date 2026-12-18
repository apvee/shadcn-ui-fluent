import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { chromium, firefox, webkit } from "playwright";
import { SHADCN_FLUENT_RADIUS_TOKENS } from "@apvee/shadcn-ui-fluent";
import { compile } from "tailwindcss";
import { FluentProvider, webLightTheme } from "@fluentui/react-components";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";

// Use the native theme sheet in the isolated Tailwind tests, including empty scans.
// The fixture controls the .fluent opt-in independently within this existing provider.
export function withProvider(html: string) {
  return renderToStaticMarkup(createElement(FluentProvider, { theme: { ...webLightTheme, ...SHADCN_FLUENT_RADIUS_TOKENS } },
    createElement("div", { dangerouslySetInnerHTML: { __html: html } })));
}

// Compile only the consumer markup. The app supplies its scope at runtime.
export async function layoutFixture(html: string) {
  const local = (file: string) => readFileSync(new URL("../../theme/css/" + file, import.meta.url), "utf8");
  const tailwind = (file: string) => readFileSync(new URL(import.meta.resolve("tailwindcss/" + file)), "utf8");
  const compiler = await compile([
    "@layer theme, base, components, utilities;",
    `@layer theme { ${tailwind("theme.css")} }`,
    `@layer base { ${tailwind("preflight.css")} }`,
    "@layer utilities { @tailwind utilities; }",
    ...Array.from(local("tailwind.css").matchAll(/@import "\.\/(.+?)";/g), m => local(m[1])),
  ].join("\n"));
  const css = compiler.build(Array.from(html.matchAll(/class="([^"]+)"/g), m => m[1].split(" ")).flat());
  const engine = { chromium, firefox, webkit }[process.env.LAYOUT_BROWSER ?? "chromium"];
  assert.ok(engine, "Expected chromium, firefox or webkit");
  const browser = await engine.launch();
  return { browser, css };
}
