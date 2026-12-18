import { light, dark } from "./consumer-themes.mjs";
import assert from "node:assert/strict";
import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { build, compileConsumer, prepareApp, sha256 } from "./consumer-build.mjs";

// The JS driver lives outside the scanned sources, so runtime-only names cannot
// cause a false positive in the sparse builds.
export async function renderApp(app) {
  const { root, prior } = app;
  const source = `
import { useEffect, useState } from "react"
import { createPortal } from "react-dom"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Table, TableBody, TableCell, TableRow } from "@/components/ui/table"
import { Alert } from "@/components/ui/alert"
import Rounded from "./examples/button-rounded"
import Colors from "./examples/alert-colors"
import Chart from "./examples/chart-example-legend"
export default function App() {
  const [content, setContent] = useState("")
  useEffect(() => { document.body.dataset.ready = "yes" }, [])
  return <>
    <Button id="stock" onClick={async () => setContent((await import("./lazy")).default)}>Open</Button>
    <div id="copy"><Rounded /></div>
    <div id="amber"><Colors /></div>
    <Alert id="warning" ${prior ? 'data-intent="warning"' : 'className="fluent-intent-warning"'}>Warning</Alert>
    <Input aria-label="Name" id="field" ${prior ? 'data-appearance="underline"' : 'className="fluent-field-underline"'} />
    <Table ${prior ? 'data-size="small" data-appearance="card"' : 'className="fluent-table-small fluent-table-card"'}>
      <TableBody><TableRow><TableCell id="cell">Cell</TableCell></TableRow></TableBody>
    </Table>
    <div style={{width: 480}}><Chart /></div>
    {content && createPortal(<Button id="portal">{content}</Button>, document.getElementById("popup"))}
  </>
}`;
  await writeFile(join(root, "App.tsx"), source);
  await writeFile(join(root, "lazy.ts"), `export default "${prior ? "before" : "after"}"`);
  await writeFile(join(root, "server.tsx"), `
import { renderToString } from "react-dom/server"
import App from "./App"
export const html = renderToString(<App />)`);
  await writeFile(join(root, "client.tsx"), `
import { hydrateRoot } from "react-dom/client"
import App from "./App"
window.setScope = (element, names) => {
  const tokens = names.split(" ")
  const theme = tokens.includes("dark") ? "${dark.name}" : "${light.name}"
  element.className = tokens.includes("fluent") ? names + " " + theme : names
}
window.start = () => hydrateRoot(document.getElementById("mount"), <App />, {
  onRecoverableError(error) { window.recovery = String(error) }
})`);
  const config = {
    root, configFile: false, publicDir: false, logLevel: "error", resolve: { alias: { "@": root } },
  };
  await mkdir(join(root, "server"), { recursive: true });
  const result = await build({ ...config, build: { ssr: join(root, "server.tsx"), outDir: "server" } });
  const server = result.output.find(chunk => chunk.isEntry);
  const { html } = await import(pathToFileURL(join(root, "server", server.fileName)));
  assert.match(html, /Get Started/);
  const client = await build({ ...config, build: { write: false, rolldownOptions: { input: join(root, "client.tsx") } } });
  assert.ok(client.output.some(chunk => chunk.isDynamicEntry));
  const scripts = Object.fromEntries(client.output.map(chunk => ["/" + chunk.fileName, chunk.code]));
  const entry = client.output.find(chunk => chunk.isEntry).fileName;
  const scope = prior ? 'data-skin="fluent"' : `class="fluent ${light.name}"`;
  return { scripts, html: `<!doctype html><html><head><link rel="stylesheet" href="/STYLE.css">
    ${prior ? "" : `<style>${light.css}${dark.css}</style>`}</head>
    <body><main id="root" ${scope}><div id="mount">${html}</div><div id="popup"></div>
    <div id="sandbox"></div><span id="mode" class="dark:underline">Mode</span></main>
    <script type="module" src="/${entry}"></script></body></html>` };
}

function site(rendered, asset) {
  const name = sha256(asset.css);
  return { html: rendered.html.replace("STYLE", name), scripts: rendered.scripts,
    styles: { ["/" + name + ".css"]: asset.css }, resources: asset.resources };
}

// Route interception confines the whole origin to this browser context.
export async function visit(page, current, ...retained) {
  const errors = [];
  page.on("pageerror", error => errors.push(error.message));
  page.on("console", event => { if (event.type() === "error") errors.push(event.text()); });
  await page.route("**/*", route => {
    const { pathname } = new URL(route.request().url());
    if (pathname === "/") return route.fulfill({ contentType: "text/html", body: current.html });
    for (const files of [current, ...retained]) {
      if (files.styles[pathname]) return route.fulfill({ contentType: "text/css", body: files.styles[pathname] });
      if (files.scripts[pathname]) return route.fulfill({ contentType: "text/javascript", body: files.scripts[pathname] });
      if (files.resources[pathname]) return route.fulfill({ contentType: "font/woff2", body: files.resources[pathname] });
    }
    errors.push(pathname);
    return route.abort();
  });
  await page.goto("https://consumer.test/");
  const paint = () => page.locator("#stock").evaluate(node => getComputedStyle(node).backgroundColor);
  const before = await paint();
  assert.equal(before, "rgb(15, 108, 189)");
  await page.evaluate(() => { window.start(); });
  await page.waitForSelector("body[data-ready=yes]");
  assert.equal(await paint(), before);
  return async () => {
    assert.equal(await page.evaluate(() => window.recovery), undefined);
    assert.deepEqual(errors, []);
  };
}

export function loadAsset(page, rendered, asset) {
  return visit(page, site(rendered, asset));
}

export async function rehearsal(browser, prior, rendered, asset) {
  prior.prior = true;
  await prepareApp(prior);
  const before = site(await renderApp(prior), await compileConsumer(prior, "none"));
  const after = site(rendered, asset);
  const live = { ...before };
  async function open() {
    const page = await browser.newPage({ reducedMotion: "reduce" });
    const check = await visit(page, live, before, after);
    await page.locator("#field").focus();
    assert.equal(await page.evaluate(() => document.activeElement.id), "field");
    assert.equal(await page.locator("#cell").evaluate(node => getComputedStyle(node).height), "34px");
    assert.ok(await page.locator("#warning").evaluate(node => {
      const probe = document.createElement("span");
      node.append(probe);
      probe.style.backgroundColor = document.querySelector("[data-skin]")
        ? "var(--fluent-colorStatusWarningBackground1)" : "var(--colorStatusWarningBackground1)";
      return getComputedStyle(node).backgroundColor === getComputedStyle(probe).backgroundColor;
    }));
    return async label => {
      await page.locator("#stock").click();
      const popup = page.locator("#popup #portal");
      assert.equal(await popup.textContent(), label);
      await page.mouse.move(900, 600);
      assert.equal(await popup.evaluate(node => getComputedStyle(node).backgroundColor), "rgb(15, 108, 189)");
      await check();
      await page.close();
    };
  }
  const oldSession = await open();
  Object.assign(live, after);
  const newSession = await open();
  await oldSession("before");
  Object.assign(live, before);
  await newSession("after");
  await (await open())("before");
}
