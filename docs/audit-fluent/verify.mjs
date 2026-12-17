// Historical comparison under the original data-skin root. See class-check.mjs for the proposed API.
// Run from the repository with Node 22.20.0. Add --browser for computed styles.
// Only the temporary consumer receives the experimental utility definitions.
import assert from "node:assert/strict"
import { createHash } from "node:crypto"
import { mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, symlinkSync, writeFileSync } from "node:fs"
import { createRequire } from "node:module"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { fileURLToPath } from "node:url"
import { brotliCompressSync, gzipSync } from "node:zlib"

const pg = fileURLToPath(new URL("../../playground/", import.meta.url))
const require = createRequire(join(pg, "package.json"))
const { build, createServer } = require("vite")
const tailwind = require("@tailwindcss/vite").default
const read = file => readFileSync(join(pg, file), "utf8")
const { hashes } = JSON.parse(read("src/demos/registry-install.json"))
const ui = "src/components/ui"
const files = readdirSync(join(pg, ui)).map(name => ui + "/" + name)
assert.equal(files.length, 64)
assert.deepEqual(files.sort(), Object.keys(hashes).sort())
for (const file of files) {
  assert.equal(createHash("sha256").update(read(file)).digest("hex"), hashes[file], file)
}
console.log("Verified all 64 Base Nova source files against the pinned manifest.")

const entry = read("src/index.css")
  .replace('source("./")', 'source(none)')
  .replace(/^@import "(?:@fontsource|\.\/demos).*$/gm, "")
  .replace(/^@source .*/m, '@source "./src";')
assert(entry.includes('@source "./src";') && entry.includes("@apvee/shadcn-ui-fluent/tailwind.css"))

const utilities = `
@utility fluent-status-success {
  :where([data-skin="fluent"]) & {
    background-color: var(--nova-success);
    color: var(--nova-success-foreground);
    border: var(--stroke-thin) solid var(--nova-success-border);
  }
}
@utility fluent-focus {
  :where([data-skin="fluent"]) &:focus-visible {
    outline: var(--stroke-thick) solid var(--nova-focus-outline);
    outline-offset: 2px;
    @media (forced-colors: active) { outline-color: Highlight; }
  }
}
`

// The copied example and the local composition import the same unchanged modules.
const local = `
import ButtonRounded from "./copied"
import { Button, buttonVariants } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
export default function Example() {
  return (
    <section data-skin="fluent" className="bg-background text-foreground font-sans">
      <div data-token-boundary="">
        <div id="copied"><ButtonRounded /></div>
        <Button id="local">Save</Button>
        <span id="status" className="rounded-sm px-2 text-sm STATUS">Saved</span>
        <a id="link" href="#status" className="underline FOCUS">Details</a>
        <Button size="lg" id="large">Save</Button>
        <Button size="lg" id="renamed" data-slot="custom-action">Save</Button>
        <a id="variants" href="#status" className={buttonVariants({size:"lg"})}>Save</a>
        <Input id="field" />
        <Input id="custom-field" data-slot="custom-field" />
        <Button id="boolean" data-disabled="false">Save</Button>
        <span id="label" data-slot="label" className="font-bold text-destructive">Warning</span>
        <div id="menu" role="menuitem" className="hover:bg-destructive">Remove</div>
        <div id="semantic" className="bg-primary">A</div>
        <div id="direct" style={{backgroundColor:"var(--color-primary,hotpink)"}}>B</div>
      </div>
    </section>
  )
}
`
const status = "fluent-status-success"
const focus = "fluent-focus"
const fixture = (a = "", b = "") => local.replace("STATUS", a).replace("FOCUS", b)

// Model adding the two definitions to the existing sheets without writing to the theme.
const { transform } = createRequire(join(pg, "../theme/package.json"))("lightningcss")
const [successRule, focusRule] = utilities.split("@utility fluent-focus")
const sheets = [...read("../theme/css/tailwind.css").matchAll(/@import "\.\/(.+?)";/g)]
assert.equal(sheets.length, 9)
for (const pilot of [false, true]) {
  const source = sheets.map(([, name]) => {
    const text = read("../theme/css/" + name)
    if (pilot && name === "feedback.css") return text + successRule
    if (pilot && name === "focus.css") return text + "\n@utility fluent-focus" + focusRule
    return text
  }).join("")
  const { code } = transform({ filename: "tailwind.css", code: Buffer.from(source), minify: true })
  console.log(pilot ? "Pilot distribution" : "Current distribution", Buffer.byteLength(source),
    code.length, gzipSync(code, {level: 9}).length, brotliCompressSync(code).length)
}

const root = mkdtempSync(join(tmpdir(), "fluent-audit-"))
const src = join(root, "src")
const alias = { "@": src }

async function compile(label, css, source, expected = []) {
  writeFileSync(join(root, "style.css"), css)
  writeFileSync(join(src, "example.tsx"), source)
  const { output } = await build({
    root, configFile: false, logLevel: "error", plugins: [tailwind()],
    build: { write: false, minify: true },
  })
  const assets = output.filter(file => file.fileName.endsWith(".css"))
  assert.equal(assets.length, 1)
  const result = assets[0].source
  const emitted = [status, focus].filter(name => result.includes("." + name))
  assert.deepEqual(emitted, expected)
  console.log(label, Buffer.byteLength(result), gzipSync(result, {level: 9}).length,
    brotliCompressSync(result).length, emitted.join(" "))
  return result
}

async function render() {
  const server = await createServer({
    root, configFile: false, resolve: { alias }, oxc: { jsx: { runtime: "automatic" } },
    server: { middlewareMode: true, ws: false, watch: null }, optimizeDeps: { noDiscovery: true },
  })
  try {
    const { default: Example } = await server.ssrLoadModule("/src/example.tsx")
    return require("react-dom/server").renderToStaticMarkup(require("react").createElement(Example))
  } finally {
    await server.close()
  }
}

async function probe(current, both, originalMarkup, enhancedMarkup) {
  const browser = await require("playwright").chromium.launch()
  try {
    console.log("Chromium", browser.version())
    const page = await browser.newPage()
    page.setDefaultTimeout(4000)
    const style = (selector, ...properties) => page.locator(selector).first().evaluate((el, keys) => {
      const css = getComputedStyle(el)
      return keys.map(key => css[key])
    }, properties)
    const geometry = ["height", "paddingLeft", "fontWeight", "backgroundColor"]
    const control = selector => style(selector, ...geometry)
    const baseline = {}
    for (const [phase, css, html] of [["current", current, originalMarkup], ["both", both, enhancedMarkup]]) {
      await page.setContent('<!doctype html><style>' + css + '</style><style>*{transition:none!important}</style>' + html)
      for (const mode of ["light", "dark", "brand", "off"]) {
        await page.evaluate(mode => {
          const section = document.querySelector("section")
          section.dataset.skin = mode === "off" ? "nova" : "fluent"
          section.classList.toggle("dark", mode === "dark")
          document.querySelector("[data-token-boundary]").style.cssText = mode === "brand"
            ? "--colorBrandBackground:#8712ad;--colorStatusSuccessBackground1:#daffed" : ""
        }, mode)
        await page.mouse.move(1100, 650)
        const button = await control("#local")
        assert.deepEqual(await control("#copied button"), button)
        assert.deepEqual(button.slice(0, 3), mode === "off" ? ["32px","10px","500"] : ["32px","12px","600"])
        if (phase === "current") baseline[mode] = button
        else assert.deepEqual(button, baseline[mode])
        const [surface] = await style("#status", "backgroundColor")
        const [semantic] = await style("#semantic", "backgroundColor")
        const [direct] = await style("#direct", "backgroundColor")
        const active = phase === "both" && mode !== "off"
        assert.equal(surface !== "rgba(0, 0, 0, 0)", active)
        if (mode === "brand") {
          assert.equal(button[3], "rgb(135, 18, 173)")
          if (active) assert.equal(surface, "rgb(218, 255, 237)")
        }
        await page.locator("#local").focus()
        await page.keyboard.press("Tab")
        assert.equal(await page.locator("#link:focus-visible").count(), 1)
        const [outline] = await style("#link", "outlineWidth")
        if (active) assert.equal(outline, "2px")
        if (mode === "off") assert.notEqual(outline, "2px")
        console.log(phase, mode, { button, surface, outline, semantic, direct })
        if (mode !== "light") continue
        for (const id of ["large","renamed","variants","boolean","label"]) console.log(id, await control("#" + id))
        for (const id of ["field","custom-field"]) {
          await page.locator("#" + id).focus()
          console.log(id, await style("#" + id, "paddingLeft", "backgroundSize", "boxShadow"))
        }
        await page.locator("#menu").hover()
        console.log("menu hover", await style("#menu", "backgroundColor"))
      }
    }
  } finally {
    await browser.close()
  }
}

try {
  symlinkSync(join(pg, "node_modules"), join(root, "node_modules"), "dir")
  mkdirSync(join(root, ui), {recursive: true})
  for (const name of ["button.tsx","input.tsx"]) writeFileSync(join(root, ui, name), read(ui + "/" + name))
  writeFileSync(join(src, "copied.tsx"), read("src/demos/audit-upstream/button-rounded.tsx"))
  writeFileSync(join(root, "index.html"), '<!doctype html><link rel="stylesheet" href="./style.css">')
  const extended = entry + utilities
  console.log("Scenario | minified bytes | gzip bytes | Brotli bytes | emitted utilities")
  const current = await compile("Current", entry, fixture())
  const withBrowser = process.argv.includes("--browser")
  const original = withBrowser && await render()
  const unused = await compile("Unused", extended, fixture())
  assert(current === unused, "Unused definitions changed the CSS")
  await compile("Status", extended, fixture(status), [status])
  await compile("Focus", extended, fixture("", focus), [focus])
  await compile("Concatenation", extended, fixture() + '\nconst cls = "fluent-" + kind')
  await compile("Comment", extended, fixture() + "\n// " + focus, [focus])
  const both = await compile("Both", extended, fixture(status, focus), [status, focus])
  if (withBrowser) await probe(current, both, original, await render())
} finally {
  rmSync(root, {recursive: true, force: true})
}
