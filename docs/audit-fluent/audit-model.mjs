// Shared test inputs. This module never writes into the repository.
import assert from "node:assert/strict"
import { readFileSync } from "node:fs"
import { createRequire } from "node:module"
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
const prototypes = [...read("docs/audit-fluent/pilot.css").replaceAll(":where(.fluent)", ':where([data-skin="fluent"])').matchAll(/^@utility (fluent-[\w-]+) \{\n[\s\S]+?^\}$/gm)]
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

export { repo, pg, require, build, createServer, tailwind, transform, read, entry, files, css, skin,
  roles, intents, variants, prototypes, withExtras, sizes }
