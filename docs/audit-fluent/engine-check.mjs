// Historical comparison under the original data-skin root. See class-check.mjs for the proposed API.
// Architecture audit only. Node 22.20.0. Use --browser for the React interaction checks.
import assert from "node:assert/strict"
import { createHash } from "node:crypto"
import { cpSync, mkdtempSync, readdirSync, readFileSync, rmSync, symlinkSync, writeFileSync } from "node:fs"
import { createRequire } from "node:module"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { fileURLToPath } from "node:url"
import { brotliCompressSync, gzipSync } from "node:zlib"
import { overrideTokens } from "../../theme/scripts/tailwind.ts"

const repo = fileURLToPath(new URL("../../", import.meta.url))
const pg = join(repo, "playground")
const require = createRequire(join(pg, "package.json"))
const { build } = require("vite")
const tailwind = require("@tailwindcss/vite").default
const read = path => readFileSync(join(repo, path), "utf8")
const { hashes } = JSON.parse(read("playground/src/demos/registry-install.json"))
const ui = "src/components/ui"
const files = readdirSync(join(pg, ui)).map(name => ui + "/" + name)
assert.equal(files.length, 64)
assert.deepEqual(files.sort(), Object.keys(hashes).sort())
for (const file of files) {
  assert.equal(createHash("sha256").update(readFileSync(join(pg, file))).digest("hex"), hashes[file], file)
}
console.log("Verified 64 pinned UI source files")
const design = read("docs/audit-fluent/pilot.css").replaceAll(":where(.fluent)", ':where([data-skin="fluent"])')
const samples = [...design.matchAll(/^@utility (fluent-[\w-]+) \{\n[\s\S]+?^\}$/gm)]
assert.deepEqual(samples.map(m => m[1]), ["fluent-status-success", "fluent-focus"])
const [status, focus] = samples.map(m => "\n" + m[0] + "\n")
const entry = read("playground/src/index.css")
  .replace('source("./")', 'source(none)')
  .replace(/^@import "(?:@fontsource|\.\/demos).*$/gm, "")
  .replace(/^@source .*/m, '@source "./src";')
  .replace("@apvee/shadcn-ui-fluent/tailwind.css", "./css/tailwind.css")
assert(entry.includes('@source "./src";') && entry.includes('"./css/tailwind.css"'))
const sizes = css => [Buffer.byteLength(css), gzipSync(css, {level: 9}).length, brotliCompressSync(css).length]
const inputs = [...read("theme/css/tailwind.css").matchAll(/@import "\.\/(.+?)";/g)].map(m => m[1])
const { transform } = createRequire(join(repo, "theme/package.json"))("lightningcss")
const extra = { "feedback.css": status, "focus.css": focus }
const sheet = name => read("theme/css/" + name)
const tokenFile = "fluent.generated.css"
const tokenSheet = sheet(tokenFile)
const roleLine = "  --nova-success: var(--fluent-colorStatusSuccessBackground1);"
assert(tokenSheet.includes(roleLine))
const withRole = tokenSheet.replace(roleLine, roleLine + "\n  --nova-audit-success: var(--fluent-colorStatusSuccessBackground1);")
// Replay the two proposed insertions in memory. All surrounding CSS stays fixed.
// The alternatives take the same public class bodies and Nova selectors as inputs.
const feedback = sheet("feedback.css")
const keyboard = sheet("focus.css")
const alertBlock = feedback.match(/    --nova-alert-icon: var\(--nova-success-foreground\);\n.*\n.*/)[0]
const chartBlock = keyboard.match(/  outline: var\(--stroke-thick\).*\n  outline-offset:.*/)[0]
const alertMarker = "    /* emit: alert-success */"
const chartMarker = "  /* emit: chart-outline */"
const sources = [feedback.replace(alertBlock, alertMarker), keyboard.replace(chartBlock, chartMarker)]
function replay({ ink = "success-foreground", stroke = "stroke-thick" } = {}) {
  const alert = alertBlock.replace("success-foreground", ink)
  const chart = chartBlock.replaceAll("stroke-thick", stroke)
  return [
    sources[0].replace(alertMarker, alert) + status.replace("success-foreground", ink),
    sources[1].replace(chartMarker, chart) + focus.replace("stroke-thick", stroke),
  ]
}
const native = [feedback + status, keyboard + focus]
assert.deepEqual(replay(), native)
const changes = options => replay(options).flatMap((text, i) => {
  const before = native[i].split("\n")
  return text.split("\n").filter((line, n) => line !== before[n])
})
assert.equal(changes({ink:"warning-foreground"}).length, 2)
assert.equal(changes({stroke:"stroke-thin"}).length, 3)
assert.equal(replay({ink:"warning-foreground"})[0].includes("--toast-icon-color: var(--nova-success-foreground)"), true)
console.log("Equal family bytes. Additional template lines / bytes", sources.join("").split("\n").length - 1,
  Buffer.byteLength(sources.join("")))
const pilot = inputs.map(name => sheet(name) + (extra[name] ?? "")).join("")
function distribution(name, source) {
  const { code } = transform({ filename: "tailwind.css", code: Buffer.from(source), minify: true })
  console.log(name, Buffer.byteLength(source), ...sizes(code))
}
console.log("Distribution: source / minified / gzip / Brotli")
distribution("Stock", inputs.map(sheet).join(""))
distribution("Status only", pilot.replace(focus, ""))
distribution("Focus only", pilot.replace(status, ""))
distribution("Pilot", pilot)
// Stress case only. Measure the cost of promoting private colors to a public catalog.
const colors = Object.keys(overrideTokens).filter(key => overrideTokens[key].startsWith("color"))
const all = colors.flatMap(key => Object.entries({bg:"background-color", text:"color", border:"border-color"})
  .map(([prefix, prop]) => `@utility fluent-${prefix}-${key} {\n  :where([data-skin="fluent"]) & { ${prop}: var(--nova-${key}); }\n}\n`))
distribution(`Stock plus ${all.length} color utilities`, inputs.map(sheet).join("") + all.join(""))
distribution("Base-36 fallback IDs", pilot.replace(/--nova-f-(\d+)/g, (_, n) => "--nova-f-" + Number(n).toString(36)))
distribution("Short fallback prefix", pilot.replaceAll("--nova-f-", "--nf-"))
const palette = [...pilot.matchAll(/^  --color-(?!chart-)[a-z]+-(\d+): .*$/gm)]
assert.equal(palette.length, 286)
palette.sort((a, b) => Number(a[1]) - Number(b[1]))
distribution("Palette by stop", pilot.replace(/^  --color-(?!chart-)[a-z]+-\d+: .*$/gm, () => palette.shift()[0]))

// Exercise a real copied alert and a chart. The toast is a selector probe only.
const app = `
import React from "react"
import { createRoot } from "react-dom/client"
import { Alert } from "@/components/ui/alert"
import { Input } from "@/components/ui/input"
import Copied from "./alert-colors"
import Chart from "./chart-example-legend"
createRoot(document.querySelector("main")).render(<>
  <div id="skin" data-skin="fluent">
    <div id="scope" data-token-boundary="">
      <div id="copied"><Copied /></div>
      <Alert id="plain">Plain</Alert>
      <Alert id="warning" data-intent="warning">Warning</Alert>
      <Alert id="success" data-intent="success"><svg />Saved</Alert>
      <div data-slot="toast" data-type="success"><i data-slot="toast-icon"><svg id="toast" /></i></div>
      <span className="STATUS" id="status">Saved</span>
      <span className="STATUS" id="collision" data-slot="label">Saved</span>
      <div className="STATUS" id="nested" data-skin="nova">Nested</div>
      <a className="FOCUS" href="#status" id="link">Link</a>
      <Input id="field" aria-invalid="true" />
      <Chart />
    </div>
    <span id="sibling" className="STATUS">Sibling</span>
  </div>
  <span id="outside" className="STATUS">Outside</span>
</>)
`

const root = mkdtempSync(join(tmpdir(), "fluent-review-"))
const src = join(root, "src")
async function compile(label, useStatus, linkClass, browser = false) {
  const code = app.replaceAll("STATUS", useStatus ? samples[0][1] : "").replace("FOCUS", linkClass)
  writeFileSync(join(src, "app.tsx"), code)
  writeFileSync(join(root, "index.html"), '<link rel="stylesheet" href="./style.css"><main></main>' +
    (browser ? '<script type="module" src="./src/app.tsx"></script>' : ""))
  const { output } = await build({
    root, configFile: false, logLevel: "error", plugins: [tailwind()],
    resolve: { alias: { "@": src } }, oxc: { jsx: { runtime: "automatic" } },
    build: { write: false, minify: true, modulePreload: false },
  })
  const styles = output.filter(file => file.fileName.endsWith(".css"))
  assert.equal(styles.length, 1)
  const css = styles[0].source
  assert.equal(css.includes(".fluent-status-success"), useStatus)
  assert.equal(css.includes(".fluent-focus"), linkClass === "fluent-focus")
  assert.equal(css.includes(".md\\:fluent-focus"), linkClass === "md:fluent-focus")
  console.log(label, ...sizes(css))
  if (browser) {
    const scripts = output.filter(file => file.type === "chunk")
    assert.equal(scripts.length, 1)
    return { css, js: scripts[0].code }
  }
  return { css }
}

async function probe(full, responsive) {
  const chromium = await require("playwright").chromium.launch()
  try {
    console.log("Chromium", chromium.version())
    const page = await chromium.newPage()
    page.setDefaultTimeout(5000)
    const errors = []
    page.on("pageerror", e => errors.push(e.message))
    const get = (selector, property) => page.locator(selector).evaluate((el, p) => getComputedStyle(el)[p], property)
    const bg = selector => get(selector, "backgroundColor")
    const ink = selector => get(selector, "color")
    const transparent = "rgba(0, 0, 0, 0)"
    const chart = "#scope svg.recharts-surface"
    async function load({css, js}) {
      await page.goto("about:blank")
      await page.setContent('<!doctype html><main></main>')
      await page.addStyleTag({ content: css + "\n* {transition:none!important}" })
      await page.addScriptTag({ content: js, type: "module" })
      await page.locator(chart).first().waitFor()
    }
    const outline = async selector => {
      await page.keyboard.press("Tab")
      await page.locator(selector).focus()
      assert.equal(await page.locator(selector + ":focus-visible").count(), 1)
      return page.locator(selector).evaluate(el => {
        const c = getComputedStyle(el)
        return [c.outlineStyle, c.outlineWidth, c.outlineOffset, c.outlineColor]
      })
    }
    await load(full)
    for (const dark of [false, true]) {
      await page.locator("#skin").evaluate((el, value) => el.classList.toggle("dark", value), dark)
      const copied = "#copied [data-slot=alert]"
      const colors = [await bg(copied), await bg("#plain"), await bg("#warning")]
      console.log(dark ? "Dark" : "Light", "copied / plain / warning", colors)
      assert.equal(colors[0], colors[1])
      assert.notEqual(colors[0], colors[2])
      await page.locator(copied).evaluate(el => el.dataset.intent = "warning")
      assert.equal(await bg(copied), colors[2])
      await page.locator(copied).evaluate(el => delete el.dataset.intent)
      assert.equal(await bg("#success"), await bg("#status"))
      assert.equal(await ink("#success > svg"), await ink("#status"))
      assert.equal(await get("#success", "borderTopColor"), await get("#status", "borderTopColor"))
      assert.equal(await bg("#outside"), transparent)
      assert.equal(await bg("#nested"), await bg("#status"))
    }
    const sibling = await bg("#sibling")
    const body = await ink("#success")
    await page.locator("#scope").evaluate(el => {
      el.style.cssText = "--colorStatusSuccessBackground1:#daffed;--colorStatusSuccessForeground1:#123456;" +
        "--colorStatusSuccessBorder1:#098765;--colorStrokeFocus2:#8712ad;--strokeWidthThick:4px"
    })
    for (const el of ["#success", "#status"]) {
      assert.equal(await bg(el), "rgb(218, 255, 237)")
      assert.equal(await get(el, "borderTopColor"), "rgb(9, 135, 101)")
    }
    assert.equal(await bg("#sibling"), sibling)
    assert.equal(await ink("#success"), body)
    for (const el of ["#status", "#toast", "#success > svg"]) assert.equal(await ink(el), "rgb(18, 52, 86)")
    assert.equal(await bg("#collision"), await bg("#status"))
    console.log("Custom normal / label ink", await ink("#status"), await ink("#collision"))
    assert.notEqual(await ink("#status"), await ink("#collision"))
    await page.locator("#collision").evaluate(el => {
      const child = document.createElement("span")
      child.className = el.className
      child.textContent = el.textContent
      el.className = ""
      el.replaceChildren(child)
    })
    assert.equal(await ink("#status"), await ink("#collision > span"))
    assert.equal(await bg("#status"), await bg("#collision > span"))
    for (const [selector, offset] of [[chart, "-4px"], ["#link", "2px"]]) {
      const result = await outline(selector)
      console.log(selector, result)
      assert.deepEqual(result, ["solid", "4px", offset, "rgb(135, 18, 173)"])
    }
    await page.locator("#field").focus()
    const field = await get("#field", "backgroundSize")
    console.log("Invalid Input", field)
    assert.match(field, /^[^,]* 4px,/)
    await page.emulateMedia({forcedColors:"active"})
    const forced = await outline("#link")
    console.log("Forced colors", forced)
    assert.deepEqual(forced.slice(0, 3), ["solid", "4px", "2px"])
    await page.emulateMedia({forcedColors:"none"})
    await page.locator("#skin").evaluate(el => el.removeAttribute("data-skin"))
    assert.equal(await bg("#status"), transparent)
    await load(responsive)
    for (const width of [767, 768]) {
      await page.setViewportSize({width, height: 900})
      const result = await outline("#link")
      console.log("Responsive", width, result)
      assert.equal(result[2] === "2px", width === 768)
    }
    assert.deepEqual(errors, [])
  } finally {
    await chromium.close()
  }
}

try {
  symlinkSync(join(pg, "node_modules"), join(root, "node_modules"), "dir")
  cpSync(join(repo, "theme/css"), join(root, "css"), {recursive: true})
  cpSync(join(pg, "src/components/ui"), join(src, "components/ui"), {recursive: true})
  for (const file of ["alert-colors.tsx", "chart-example-legend.tsx"]) {
    cpSync(join(pg, "src/demos/audit-upstream", file), join(src, file))
  }
  writeFileSync(join(root, "style.css"), entry)
  console.log("Consumer: minified / gzip / Brotli")
  const baseline = await compile("Stock", false, "")
  for (const [name, rule] of Object.entries(extra)) writeFileSync(join(root, "css", name), sheet(name) + rule)
  const unused = await compile("Unused", false, "")
  assert(baseline.css === unused.css, "Unused definitions changed the app CSS")
  writeFileSync(join(root, "css", tokenFile), withRole)
  writeFileSync(join(root, "css/feedback.css"), sheet("feedback.css") + status.replace("--nova-success)", "--nova-audit-success)"))
  const withUnusedRole = await compile("Unused with a new boundary role", false, "")
  assert(withUnusedRole.css.includes("--nova-audit-success:"))
  writeFileSync(join(root, "css", tokenFile), tokenSheet)
  writeFileSync(join(root, "css/feedback.css"), sheet("feedback.css") + status)
  const browser = process.argv.includes("--browser")
  const full = await compile("Both", true, "fluent-focus", browser)
  const responsive = await compile("Responsive only", false, "md:fluent-focus", browser)
  if (browser) await probe(full, responsive)
} finally {
  rmSync(root, {recursive: true, force: true})
}
