// Run the repository's Chromium suite against a temporary class-based Playground.
// Adapt consumers and test locators only. Do not edit the installed components.
import assert from "node:assert/strict"
import { execFileSync } from "node:child_process"
import { createHash } from "node:crypto"
import { mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { repo, pg, read } from "./audit-model.mjs"
import { model, names } from "./class-model.mjs"

const root = mkdtempSync(join(tmpdir(), "fluent-playground-"))
const cwd = join(root, "playground")
const env = { ...process.env, PLAYGROUND_BASE: "/shadcn-ui-fluent/" }
function edit(path, modify) {
  const file = join(cwd, path)
  const before = readFileSync(file, "utf8")
  const after = modify(before)
  assert.notEqual(after, before, path)
  writeFileSync(file, after)
}
function run(...args) {
  execFileSync(process.execPath, args, {cwd, env, stdio:"inherit"})
}
function map(group) {
  const pairs = names[group].map(name => [name.slice(("fluent-" + group + "-").length), name])
  return "const options: Record<string, string> = " + JSON.stringify(Object.fromEntries(pairs)) + "\n"
}
try {
  const archive = execFileSync("git", ["archive","HEAD","playground","theme"], {cwd:repo, maxBuffer:64*1024*1024})
  execFileSync("tar", ["-xf","-","-C",root], {input:archive})
  for (const dir of ["", "theme", "playground"]) symlinkSync(join(repo,dir,"node_modules"),join(root,dir,"node_modules"),"dir")
  const local = model(process.argv.includes("--compact") ? "compact" : "utility")
  for (const [file, text] of Object.entries(local)) writeFileSync(join(root,"theme/css",file), text)
  // Resolve the test graph explicitly. A workspace symlink would use the original CSS.
  edit("src/index.css", s => s.replace("@apvee/shadcn-ui-fluent/tailwind.css","../../theme/css/tailwind.css"))
  edit("src/Header.tsx", s => s.replace("in-data-[skin=fluent]", "in-[.fluent]"))
  edit("src/App.tsx", s => s.replaceAll('className={`playground ', 'className={`playground ${skin === "fluent" ? "fluent" : ""} ')
    .replaceAll("data-skin={skin} ", ""))
  edit("src/usePlaygroundTheme.ts", s => s.replaceAll('host.getAttribute("data-skin")', '(host.classList.contains("fluent") ? "fluent" : "nova")')
    .replace('"data-skin", "class"', '"class"'))
  for (const name of ["preview/gallery-accents.generated","local/extras/toast","local/pages/toast-positions","local/pages/progress-example"]) {
    edit("src/demos/"+name+".css", s => s.replaceAll('[data-skin="fluent"]',".fluent").replaceAll('[data-skin="nova"]',".playground:not(.fluent)"))
  }
  edit("src/demos/local/extras/toast.tsx", s => s.replace('data-demo-appearance="inverted"', 'className="fluent-toast-inverted"'))
  edit("src/demos/local/extras/toast.css", s => s.replace('[data-demo-appearance="inverted"]', '.fluent-toast-inverted'))
  edit("src/demos/AlertIntents.tsx", s => map("intent") + s.replace("data-intent={intent}", "className={options[intent]}"))
  for (const [name, group] of [["CardAppearances","card"],["FieldAppearances","field"]]) {
    edit("src/demos/"+name+".tsx", s => map(group) + s
      .replaceAll(/data-appearance=\{appearance\} className="([^"]+)"/g, 'className={"$1 " + (options[appearance ?? ""] ?? "")}')
      .replaceAll('data-appearance={appearance}', 'className={options[appearance ?? ""]}'))
  }
  for (const name of ["TableDensity","local/documented/data-table-demo","local/documented/data-table-rtl","local/extras/table"]) {
    edit("src/demos/"+name+".tsx", s => s.replaceAll("in-[[data-skin=fluent]]:", "in-[.fluent]:")
      .replaceAll("in-[[data-skin=nova]]:", "in-[.playground:not(.fluent)]:")
      .replaceAll('data-size={size} data-appearance={card ? "card" : undefined}',
        'className={[card && "fluent-table-card", size === "small" && "fluent-table-small", size === "extra-small" && "fluent-table-extra-small"].filter(Boolean).join(" ")}'))
  }
  edit("src/TypographyProviderSample.tsx", s => s.replaceAll('data-typography="body-1"', 'className="fluent-type-body-1"'))
  edit("src/TypographyGuide.tsx", s => map("type") + s
    .replace('"[data-typography]"', '"[data-role-sample] > span:first-of-type"')
    .replaceAll('`data-typography="${role}"`', 'options[role]')
    .replace("data-typography={role}", "className={options[role]}")
    .replace('data-typography="caption-1" className="font-semibold"', 'className="fluent-type-caption-1 font-semibold"')
    .replace('data-typography="unknown"', 'className="fluent-type-unknown"'))
  edit("scripts/browser.test.ts", s => s
    .replaceAll(".playground[data-skin]",".playground.fluent")
    .replaceAll("[data-skin=nova]",":not(.fluent)").replaceAll("[data-skin=fluent]",".fluent")
    .replaceAll('[data-skin="fluent"]', '.fluent').replace('<main data-skin="fluent">','<main class="fluent">')
    .replace('dark.dataset.skin = "fluent";','').replace('dark.className = "dark";','dark.className = "fluent dark";')
    .replace('light.dataset.skin = "fluent";','light.classList.add("fluent");')
    .replace('el.closest("[data-skin]")?.getAttribute("data-skin")','el.closest(".fluent")?.classList.contains("fluent")')
    .replace('["fluent", "600px"', '[true, "600px"').replace('el.closest("[data-skin]")!', 'el.closest(".fluent")!')
    .replace('el.setAttribute("data-size", size);', 'el.classList.remove("fluent-table-small", "fluent-table-extra-small"); if (size !== "medium") el.classList.add("fluent-table-" + size);')
    .replace('[data-typography="display"]','.fluent-type-display')
    .replace("'data-typography=\"large-title\"'", "'fluent-type-large-title'")
    .replace('data-typography="large-title" class="text-sm', 'class="fluent-type-large-title text-sm')
    .replaceAll(/data-typography="([^"]+)"/g, 'class="fluent-type-$1"'))
  const { hashes } = JSON.parse(read("playground/src/demos/registry-install.json"))
  for (const [name, hash] of Object.entries(hashes)) {
    assert.equal(createHash("sha256").update(readFileSync(join(cwd,name))).digest("hex"),hash)
  }
  console.log("Pinned UI files verified", Object.keys(hashes).length)
  run("scripts/reference/generate.mjs")
  run("node_modules/vite/bin/vite.js","build","--logLevel","error")
  run("--test","scripts/browser.test.ts")
} finally {
  rmSync(root, {recursive:true, force:true})
}
