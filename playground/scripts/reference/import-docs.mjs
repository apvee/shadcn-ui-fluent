// Import only prop names and defaults. Neither MDX nor remote code runs at build time.
import { readFileSync, writeFileSync, readdirSync } from "node:fs"
import { resolve } from "node:path"
import { execFileSync } from "node:child_process"

const checkout = process.argv[2]
if (!checkout) throw new Error("Pass the shadcn checkout as the first argument")
const { revision } = JSON.parse(readFileSync(new URL("../../src/demos/registry-install.json", import.meta.url)))
const head = execFileSync("git", ["-C", checkout, "rev-parse", "HEAD"], { encoding: "utf8" }).trim()
if (head !== revision) throw new Error("Expected shadcn at " + revision)

const directory = resolve(checkout, "apps/v4/content/docs/components/base")
const tables = {}
for (const file of readdirSync(directory).filter(name => name.endsWith(".mdx")).sort()) {
  const page = file.slice(0, -4)
  let section, part, columns
  for (const line of readFileSync(resolve(directory, file), "utf8").split("\n")) {
    if (line.startsWith("## ")) section = line.slice(3).trim()
    if (line.startsWith("### ")) part = line.slice(4).trim()
    if (!line.startsWith("|")) {
      columns = undefined
      continue
    }
    const cells = line.split(/(?<!\\)\|/).slice(1, -1).map(s => s.trim().replaceAll("`", ""))
    if (["Prop", "Property"].includes(cells[0])) {
      columns = cells.includes("Type") ? cells : undefined
      continue
    }
    if (!columns || !/^\w/.test(cells[0]) || section === "useSidebar") continue
    const name = { sidebar: section, chart: "ChartTooltipContent", "alert-dialog": "AlertDialogContent" }[page] ?? part
    const value = cells[columns.indexOf("Default")]
    const target = (tables[page] ??= {})[name] ??= {}
    target[cells[0]] = value && value !== "-" ? value : null
  }
}
writeFileSync(new URL("./shadcn.json", import.meta.url), JSON.stringify({ revision, tables }, null, 2) + "\n")
