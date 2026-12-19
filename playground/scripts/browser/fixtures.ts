import assert from "node:assert/strict";
import { after, before } from "node:test";
import { galleryAccents, type GalleryAccent } from "../../src/demos/preview/gallery-accents.ts";
import { chromium, type Browser, type Page } from "playwright";
import { preview, type PreviewServer } from "vite";

export let server: PreviewServer;
export let browser: Browser;

before(async () => {
  server = await preview({ preview: { host: "127.0.0.1", port: 0 } });
  browser = await chromium.launch({ args: ["--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1"] });
});
after(async () => {
  await browser?.close();
  await server?.close();
});

export async function open(t: import("node:test").TestContext, query: string, viewport?: { width: number; height: number }) {
  const page = await browser.newPage({ viewport, permissions: ["clipboard-read", "clipboard-write"] });
  t.after(() => page.close());
  page.setDefaultTimeout(10000);
  const errors: string[] = [];
  page.on("pageerror", e => errors.push(e.message));
  page.on("console", msg => {
    if (/width\(0\) and height\(0\)/.test(msg.text())) errors.push(msg.text());
  });
  t.after(() => assert.deepEqual(errors, []));
  await page.goto(server.resolvedUrls!.local[0] + query);
  return page;
}

export async function referenceReady(page: import("playwright").Page) {
  const section = page.locator('section[aria-labelledby="api-reference"]');
  const search = section.getByRole("searchbox", { name: "Search props" });
  const failure = section.getByRole("alert");
  await search.or(failure).first().waitFor();
  assert.ok(await search.isVisible(), "API reference unavailable. Build the Playground with pnpm build:playground.");
  return search;
}

// Exercise the installed Nova markup, including the classes retained by cn().
export async function example(page: import("playwright").Page, component: string, selector: string) {
  await page.goto(server.resolvedUrls!.local[0] + "?component=" + component);
  const target = page.locator("main [data-slot=example-content] " + selector).first();
  await target.waitFor({ state: "attached" });
  return target;
}

// Composite translucent ink over the actual stack of solid surfaces in sRGB.
export function contrast(el: Element, graphic: boolean | "outline") {
  const ctx = document.createElement("canvas").getContext("2d", { willReadFrequently: true })!;
  const luminance = () => {
    const [r, g, b] = Array.from(ctx.getImageData(0, 0, 1, 1).data, byte => {
      const c = byte / 255;
      return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  };
  const paint = (color: string) => {
    ctx.fillStyle = color;
    ctx.fillRect(0, 0, 1, 1);
  };
  const layers = [];
  for (let node = graphic === true ? el.parentElement : el; node; node = node.parentElement) {
    layers.unshift(getComputedStyle(node).backgroundColor);
  }
  layers.forEach(paint);
  const surface = luminance();
  for (let node: Element | null = el; node; node = node.parentElement) ctx.globalAlpha *= Number(getComputedStyle(node).opacity);
  const css = getComputedStyle(el, el.matches("[data-slot=code-block-line]") ? "::after" : null);
  paint(graphic === "outline" ? css.outlineColor : graphic ? css.backgroundColor : css.color);
  const ink = luminance();
  return (Math.max(ink, surface) + 0.05) / (Math.min(ink, surface) + 0.05);
}

export async function choosePalette(page: Page, accent: GalleryAccent, dark: boolean) {
  const header = page.locator("header.sticky");
  await header.getByRole("radio", { name: dark ? "Dark" : "Light", exact: true }).check();
  if (await page.locator(".playground").getAttribute("data-gallery-accent") !== accent) {
    await header.getByLabel("Fluent accent").click();
    await page.getByRole("option", { name: galleryAccents[accent] }).click();
  }
}
