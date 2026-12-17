// Compare visual attributes and literal classes on identical markup. No product edits.
import assert from "node:assert/strict"
import { cpSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from "node:fs"
import { createRequire } from "node:module"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { fileURLToPath } from "node:url"
import { brotliCompressSync, gzipSync } from "node:zlib"

const repo = fileURLToPath(new URL("../../", import.meta.url))
const pg = join(repo, "playground")
const require = createRequire(join(pg, "package.json"))
const { build, createServer } = require("vite")
const tailwind = require("@tailwindcss/vite").default
const { transform } = createRequire(join(repo, "theme/package.json"))("lightningcss")
const read = file => readFileSync(join(repo, file), "utf8")
const entry = read("playground/src/index.css")
  .replace('source("./")', 'source(none)')
  .replace(/^@import "(?:@fontsource|\.\/demos).*$/gm, "")
  .replace(/^@source .*/m, '@source "./src";')
  .replace("@apvee/shadcn-ui-fluent/tailwind.css", "./css/tailwind.css")
const files = [...read("theme/css/tailwind.css").matchAll(/@import "\.\/(.+?)";/g)].map(m => m[1])
const css = Object.fromEntries(files.map(name => [name, read("theme/css/" + name)]))
const generated = css["fluent.generated.css"]
const feedback = css["feedback.css"]
const start = generated.lastIndexOf("@layer components {")
assert(start > 0)
const roles = [...generated.slice(start).matchAll(/\[data-typography="([^"]+)"\] \{\n([^}]+)\}/g)]
assert.equal(roles.length, 17)
const skin = '[data-skin="fluent"]'
const alert = skin + ' [data-slot="alert"]'
const typeClasses = roles.map(([, role, body]) =>
  `@utility fluent-type-${role} {\n  :where(${skin}) & {\n${body}  }\n}\n`).join("")
const typeOnly = generated.slice(0, start) + typeClasses
const typeBoth = generated + typeClasses
const intents = {
  info: ["muted", "border", "muted-foreground"],
  success: ["nova-success", "nova-success-border", "nova-success-foreground"],
  warning: ["nova-warning", "nova-warning-border", "nova-warning-icon"],
  error: ["nova-danger", "nova-danger-border", "nova-danger-foreground"],
}
function paint(name, direct = false) {
  const keys = direct ? ["background-color", "border-color", "--nova-alert-icon"] :
    ["--nova-alert-bg", "--nova-alert-edge", "--nova-alert-icon"]
  return intents[name].map((v, i) => "  " + keys[i] + ": var(--" + v + ");").join("\n")
}
const intentClasses = direct => Object.keys(intents).map(name =>
  `@utility fluent-intent-${name} {
  &:where(${alert}) {
${paint(name, direct)}
  }
}
`).join("")
// Reset inherited values on each nested alert. The unlayered owner paints the
// properties. In dual mode recognized attributes take precedence over classes.
function bridged(legacy) {
  const initial = feedback.indexOf(alert + " {")
  const geometry = feedback.indexOf("  color: var(--foreground);", initial)
  const branches = feedback.indexOf('  &:where(\n    [data-intent="error"]', geometry)
  const icon = feedback.indexOf("  & > svg {", branches)
  assert(initial > 0 && geometry > initial && branches > geometry && icon > branches)
  const preserved = legacy ? Object.keys(intents).map(name =>
    `  &[data-intent="${name}"] {
${paint(name)}
  }
`).join("") : ""
  return feedback.slice(0, initial) + `@layer components {
${alert} {
${paint("info")}
  &.text-destructive {
${paint("error")}
  }
}
}
${alert} {
  background-color: var(--nova-alert-bg);
  border-color: var(--nova-alert-edge);
` + feedback.slice(geometry, branches) + preserved + feedback.slice(icon) + "\n" + intentClasses(false)
}
const staticClass = feedback.replaceAll(/\[data-intent="(\w+)"\]/g, ".fluent-intent-$1")
const staticBoth = feedback.replaceAll(/\[data-intent="(\w+)"\]/g, ':is($&,.fluent-intent-$1)')
const prototypes = [...read("docs/audit-fluent/engine-design.md").matchAll(/^@utility (fluent-[\w-]+) \{\n[\s\S]+?^\}$/gm)]
assert.equal(prototypes.length, 2)
const variants = {
  stock: [generated, feedback],
  naive: [generated, feedback + "\n" + intentClasses(true)],
  static: [generated, staticClass],
  alertOnly: [generated, bridged(false)],
  typeOnly: [typeOnly, feedback],
  hybrid: [typeOnly, staticClass],
  classOnly: [typeOnly, bridged(false)],
  dual: [typeBoth, bridged(true)],
  expanded: [typeOnly, bridged(false) + "\n" + prototypes[0][0] + "\n"],
  staged: [typeOnly, bridged(true) + "\n" + prototypes[0][0] + "\n"],
  aliases: [typeOnly, staticBoth + "\n" + prototypes[0][0] + "\n"],
}
const withExtras = key => ["expanded","staged","aliases"].includes(key)
const sizes = code => [Buffer.byteLength(code), gzipSync(code, {level: 9}).length, brotliCompressSync(code).length]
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
