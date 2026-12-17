// Historical comparison under the original data-skin root. See class-check.mjs for the proposed API.
// Compare visual attributes and literal classes on identical markup. No product edits.
import assert from "node:assert/strict"
import { cpSync, mkdtempSync, rmSync, symlinkSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { repo, pg, require, build, createServer, tailwind, transform, read, entry, files, css, roles,
  intents, variants, prototypes, withExtras, sizes } from "./audit-model.mjs"

const root = mkdtempSync(join(tmpdir(), "fluent-options-"))
const write = (file, text) => writeFileSync(join(root, file), text)
const candidates = [...Object.keys(intents).map(k => "fluent-intent-" + k), ...roles.map(m => "fluent-type-" + m[1])]
const stockClasses = "bg-amber-50 border-amber-200 text-amber-900 text-destructive font-semibold font-normal text-sm leading-7 font-mono"
async function compile(mode, usage) {
  const [tokens, alerts] = variants[mode]
  write("css/fluent.generated.css", tokens)
  write("css/feedback.css", alerts)
  write("css/focus.css", css["focus.css"] + (withExtras(mode) ? "\n" + prototypes[1][0] + "\n" : ""))
  const list = usage === "all" ? candidates : usage === "two" ? ["fluent-intent-warning", "fluent-type-caption-1"] : []
  const more = withExtras(mode) && usage === "all" ? prototypes.map(m => m[1]) : []
  write("src/candidates.html", '<div class="' + [stockClasses, ...list, ...more].join(" ") + '"></div>')
  const { output } = await build({root, configFile:false, logLevel:"error", plugins:[tailwind()], build:{write:false, minify:true}})
  const styles = output.filter(file => file.fileName.endsWith(".css"))
  assert.equal(styles.length, 1)
  const result = styles[0].source
  console.log(mode, usage, ...sizes(result))
  if (["classOnly","dual","expanded","staged"].includes(mode)) {
    for (const candidate of candidates) assert.equal(result.includes("." + candidate), list.includes(candidate), candidate)
    for (const [,name] of prototypes) assert.equal(result.includes("." + name), more.includes(name), name)
  }
  return result
}
// Render the unchanged Alert with the same conflicting utility list as the copied example.
async function reactAlerts() {
  const server = await createServer({
    root, configFile:false, oxc:{jsx:{runtime:"automatic"}},
    server:{middlewareMode:true, ws:false, watch:null}, optimizeDeps:{noDiscovery:true},
  })
  try {
    const { Alert } = await server.ssrLoadModule("/src/components/ui/alert.tsx")
    const { createElement } = require("react")
    const { renderToStaticMarkup } = require("react-dom/server")
    const amber = read("playground/src/demos/audit-upstream/alert-colors.tsx").match(/<Alert className="([^"]+)"/)[1]
    return [["warning",""],[undefined,"fluent-intent-warning"],["info",""],["info","fluent-intent-warning"]]
      .map(([intent,name]) => renderToStaticMarkup(createElement(Alert, {
        "data-intent":intent, className:amber + " " + name,
      }, createElement("svg"), "Warning"))).join("")
  } finally { await server.close() }
}
async function browserChecks(styles) {
  const markup = await reactAlerts()
  const browser = await require("playwright").chromium.launch()
  try {
    const page = await browser.newPage()
    for (const dark of [false,true]) {
      await page.setContent('<!doctype html><style>' + styles.staged + '</style><section data-skin="fluent" class="' +
        (dark ? "dark" : "") + '">' + markup + '</section>')
      const actual = await page.locator('[data-slot="alert"]').evaluateAll(nodes => nodes.map(el => {
        const c = getComputedStyle(el)
        return [c.backgroundColor, c.borderTopColor, c.color, getComputedStyle(el.querySelector("svg")).color]
      }))
      assert.equal(actual.length, 4)
      assert.deepEqual(actual[0], actual[1])
      assert.notDeepEqual(actual[1], actual[2])
      assert.deepEqual(actual[2], actual[3])
      console.log("Staged React Alert", dark ? "dark" : "light", "warning matches, mixed info takes precedence")
    }
    // Synthetic DOM isolates selectors. The React probe in engine-check tests the copied source.
    const tree = (attrs, mode) => {
      const field = (kind, value) => attrs ? `data-${kind}="${value}"` : ""
      const token = (kind, value) => attrs ? "" : "fluent-" + kind + "-" + value
      const box = (value, destructive, child = "") => `<div data-slot="alert" ${field("intent", value)}
        class="border bg-amber-50 border-amber-200 ${destructive ? "text-destructive" : "text-amber-900"} ${token("intent", value)}"><svg></svg>Message${child}</div>`
      const lines = [...Object.keys(intents), "unknown"].flatMap(name => [box(name, false), box(name, true)])
      lines.push(box("warning", false, box("unknown", false)))
      const types = roles.flatMap(([,role]) => ["", "font-semibold", "text-sm font-normal leading-7 font-mono"].map(extra =>
        `<span ${attrs === true ? field("typography", role) : ""} class="${attrs === true ? "" : "fluent-type-" + role} ${extra}">Example</span>`))
      const custom = mode === "provider" ? 'data-token-boundary style="--colorStatusWarningBackground1:#afdeca;--fontSizeBase200:19px"' : ""
      return `<section ${mode === "off" ? "" : 'data-skin="fluent"'} class="${mode === "dark" ? "dark" : ""}"><article ${custom}>${lines.join("")}${types.join("")}</article></section>`
    }
    async function readStyles(key, attrs) {
      await page.setContent("<!doctype html><style>" + styles[key] + "</style>" +
        ["light","dark","provider","off"].map(mode => tree(attrs, mode)).join(""))
      return page.evaluate(() => {
        const sample = (selector, props) => Array.from(document.querySelectorAll(selector), el => {
          const s = getComputedStyle(el)
          return props.map(p => s[p])
        })
        return [
          sample('[data-slot="alert"]', ["backgroundColor","borderTopColor","color"]),
          sample("svg", ["color"]),
          sample("span", ["fontSize","lineHeight","fontFamily","fontWeight"]),
        ]
      })
    }
    for (const forcedColors of ["none","active"]) {
      await page.emulateMedia({forcedColors})
      const original = await readStyles("stock", true)
      assert.deepEqual(original.map(row => row.length), [48,48,204])
      for (const [mode, attrs] of [["naive",false],["static",false],["hybrid",false],["classOnly",false],["dual",true],["dual",false],["expanded",false],["staged","oldIntent"],["staged",false],["aliases","oldIntent"],["aliases",false]]) {
        const current = await readStyles(mode, attrs)
        const mismatches = current.map((row, i) => row.filter((v,j) => JSON.stringify(v) !== JSON.stringify(original[i][j])).length)
        const alertsOnly = mode === "naive" || mode === "static"
        console.log(forcedColors, mode, attrs ? "attributes" : "classes", "different alerts / icons / text",
          alertsOnly ? [...mismatches.slice(0, 2), "n/a"] : mismatches)
        if (mode === "naive" && forcedColors === "none") {
          console.log("Warning original / direct class", original[0][4], current[0][4])
          assert.notDeepEqual(original[0][4], current[0][4])
        }
        if (mode === "static") assert.deepEqual(mismatches.slice(0, 2), [0,0])
        if (!alertsOnly) assert.deepEqual(mismatches, [0,0,0])
      }
    }
  } finally { await browser.close() }
}
try {
  symlinkSync(join(pg, "node_modules"), join(root, "node_modules"), "dir")
  cpSync(join(repo, "theme/css"), join(root, "css"), {recursive:true})
  cpSync(join(pg, "src/components/ui"), join(root, "src/components/ui"), {recursive:true})
  write("index.html", '<link rel="stylesheet" href="./style.css">')
  write("style.css", entry)
  console.log("Distribution: source / minified / gzip / Brotli")
  for (const [key, [tokens, alerts]] of Object.entries(variants)) {
    const combined = {...css, "fluent.generated.css":tokens, "feedback.css":alerts}
    if (withExtras(key)) combined["focus.css"] += "\n" + prototypes[1][0] + "\n"
    const source = files.map(file => combined[file]).join("")
    const { code } = transform({filename:"tailwind.css",code:Buffer.from(source),minify:true})
    console.log(key, Buffer.byteLength(source), ...sizes(code))
  }
  console.log("Consumer: minified / gzip / Brotli")
  const styles = {}
  for (const key of Object.keys(variants)) {
    if (!["stock", "naive"].includes(key)) await compile(key, "none")
    if (["classOnly", "hybrid", "dual", "typeOnly"].includes(key) || withExtras(key)) await compile(key, "two")
    styles[key] = await compile(key, "all")
  }
  if (process.argv.includes("--browser")) await browserChecks(styles)
} finally {
  rmSync(root, {recursive:true, force:true})
}
