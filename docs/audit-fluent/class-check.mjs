// Compare identical consumer scans and computed styles with zero product changes.
import assert from "node:assert/strict"
import { cpSync, mkdtempSync, rmSync, symlinkSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { repo, pg, read, require, build, tailwind, transform, entry, files, sizes, skin } from "./audit-model.mjs"
import { model, names, all } from "./class-model.mjs"

const root = mkdtempSync(join(tmpdir(), "fluent-scopes-"))
const write = (file, value) => writeFileSync(join(root,file), value)
const results = {}
const two = ["fluent-type-caption-1", "fluent-intent-warning"]
const modes = ["stock", "scope", "static", "utility", "compact-utility", "compact"]
const sources = Object.keys(JSON.parse(read("playground/src/demos/registry-install.json")).hashes)
assert.equal(sources.length,64)
const slots = sources.flatMap(file => {
  const values = [...read("playground/"+file).matchAll(/(?:data-slot=|\bslot: )"([^"]+)"/g)]
  return [...new Set(values.map(m => m[1]))].map(name => ({file,name}))
})
function hooks(sheets) {
  return files.flatMap(sheet => {
    const css = sheets[sheet].replace(/\/\*[^]*?\*\//g,"")
    return slots.filter(({name}) => css.includes('[data-slot="'+name+'"]')).map(({file,name}) => [file,name,sheet])
  })
}
const original = hooks(model("stock"))
assert.equal(original.length,213)
for (const name of all) assert(read("docs/audit-fluent/visual-variants.md").includes("`"+name+"`"),name)
async function measure(mode) {
  const sheets = model(mode)
  assert.deepEqual(hooks(sheets),original)
  const source = files.map(file => sheets[file]).join("")
  const {code} = transform({filename:"tailwind.css",code:Buffer.from(source),minify:true})
  const bytes = [Buffer.byteLength(source), ...sizes(code)]
  console.log(mode, "distribution", ...bytes)
  if (mode === "compact") assert(bytes.every((n,i) => n < [200000,175000,24000,20000][i]))
  for (const [file,value] of Object.entries(sheets)) write("css/" + file, value)
  const baseline = mode === "stock" || mode === "scope"
  const fixed = [...names.card, ...names.field, ...names.table, ...(mode.endsWith("utility") ? [] : names.intent)]
  for (const [label, used] of Object.entries(baseline ? {none:[]} : {none:[], two, all})) {
    write("src/candidates.html", '<div class="text-destructive border font-semibold text-sm ' + used.join(" ") + '"></div>')
    const {output} = await build({root,configFile:false,plugins:[tailwind()],logLevel:"error",build:{write:false,minify:true}})
    const assets = output.filter(file => file.fileName.endsWith(".css"))
    assert.equal(assets.length,1)
    const result = assets[0].source
    for (const name of all) {
      assert.equal(new RegExp("\\." + name + "(?![\\w-])").test(result),
        !baseline && (fixed.includes(name) || used.includes(name)), mode+" "+label+" "+name)
    }
    console.log(mode, label, ...sizes(result))
    results[mode] = result
  }
}

// Match real forwarding paths. The companion Playground suite exercises live React.
function fixture(old, state) {
  function prop(name, attr) {
    return old ? `data-${attr}="${name.split("-").slice(2).join("-")}"` : ""
  }
  const cls = (...list) => old ? "" : list.join(" ")
  const items = [
    ...names.type.flatMap(n => ["","font-semibold","text-sm"].map(extra =>
      `<span ${prop(n,"typography")} class="${cls(n)} ${extra}">Caption</span>`)),
    ...names.intent.flatMap(n => ["","text-destructive"].map(extra =>
      `<div data-slot="alert" ${prop(n,"intent")} class="border ${cls(n)} ${extra}"><svg></svg>Alert</div>`)),
    ...names.card.flatMap(n => ["","checked","checked disabled"].map(s =>
      `<div data-slot="card" ${prop(n,"appearance")} class="relative ${cls(n)}"><input type="checkbox" data-card-selection ${s}>Card</div>`)),
    ...names.field.flatMap(n => ["",'aria-invalid="true"',"disabled"].map(s => {
      const field = prop(n,"appearance")
      return `<input data-slot="input" ${field} class="${cls(n)}" ${s}>
        <textarea data-slot="textarea" ${field} class="${cls(n)}" ${s}></textarea>
        <div data-slot="input-group" class="${cls(n)}"><input role="combobox" data-slot="input-group-control" ${field} ${s}></div>
        <div data-slot="native-select-wrapper" class="${cls(n)}"><select data-slot="native-select" ${field} ${s}><option>A</option></select></div>`
    })),
    ...["",names.table[0]].flatMap(surface => ["",...names.table.slice(1)].map(size =>
      `<div data-slot="table-container"><table data-slot="table" ${surface && prop(surface,"appearance")} ${size && prop(size,"size")}
       class="${cls(surface,size)}"><tbody><tr data-slot="table-row"><td data-slot="table-cell">Cell</td></tr></tbody></table></div>`))
  ]
  const scope = state === "off" ? "" : old ? skin.slice(1,-1) : ""
  const classes = [!old && state !== "off" && "fluent",state === "dark" && "dark"].filter(Boolean).join(" ")
  const boundary = state === "provider" ? 'data-token-boundary style="--colorStatusWarningBackground1:#afdeca;--fontSizeBase200:19px"' : ""
  return `<main ${scope} class="${classes}">
    <article ${boundary}>${items.join("")}<strong class="fluent-status-success">Status</strong><a href="#" class="fluent-focus">Link</a></article></main>`
}
async function checkBrowser() {
  const browser = await require("playwright").chromium.launch()
  try {
    const page = await browser.newPage()
    for (const forcedColors of ["none","active"]) {
      await page.emulateMedia({forcedColors})
      for (const state of ["light","dark","provider","off"]) {
        let reference
        for (const mode of ["stock","compact","utility"]) {
          await page.setContent("<!doctype html><style>"+results[mode]+"*{transition:none!important}</style>"+fixture(mode==="stock",state))
          await page.locator("a").focus()
          const {values, custom} = await page.evaluate(() => {
            const props = ["color","backgroundColor","borderTopColor","borderBottomWidth","borderRadius","boxShadow",
              "fontFamily","fontSize","lineHeight","fontWeight","height","outlineWidth","outlineColor"]
            const row = (el, pseudo) => {
              const c = getComputedStyle(el,pseudo)
              return props.map(key => c[key])
            }
            const values = [...document.querySelectorAll("[data-slot], svg, span")].map(el => row(el))
            for (const node of document.querySelectorAll('[data-slot="card"]')) values.push(row(node,"::after"))
            return {values, custom:[row(document.querySelector("strong")),row(document.querySelector("a"))]}
          })
          if (!reference) reference = {values,custom}
          assert.equal(values.length,reference.values.length)
          values.forEach((v,i) => assert.deepEqual(v,reference.values[i],`${mode} ${state} ${forcedColors} row ${i} ${JSON.stringify([v,reference.values[i]])}`))
          if (state === "off") assert.deepEqual(custom,reference.custom)
          else if (mode !== "stock" && forcedColors === "none") {
            assert.notEqual(custom[0][1],reference.custom[0][1])
            assert.equal(custom[1][11],"2px")
          }
        }
        console.log("Matched", state, forcedColors, reference.values.length, "rows per model")
      }
    }
  } finally { await browser.close() }
}
try {
  symlinkSync(join(pg,"node_modules"),join(root,"node_modules"),"dir")
  cpSync(join(repo,"theme/css"),join(root,"css"),{recursive:true})
  cpSync(join(pg,"src/components/ui"),join(root,"src/components/ui"),{recursive:true})
  write("index.html",'<link rel="stylesheet" href="./style.css">')
  write("style.css",entry)
  console.log("Distribution includes source first. All rows end with minified / gzip / Brotli.")
  for (const mode of modes) await measure(mode)
  if (process.argv.includes("--browser")) await checkBrowser()
} finally { rmSync(root,{recursive:true,force:true}) }
