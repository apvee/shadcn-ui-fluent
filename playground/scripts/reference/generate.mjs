import { readFileSync, readdirSync, mkdirSync, writeFileSync } from "node:fs"
import { resolve } from "node:path"
import { fileURLToPath } from "node:url"
import ts from "typescript"
import { componentNames } from "../../src/demos/catalog.generated.ts"
import { documentedComponentNames } from "../../src/demos/documented/catalog.generated.ts"
import { fallback } from "./copy.mjs"
import { documentation } from "../../src/reference/sources.ts"
import snapshot from "./shadcn.json" with { type: "json" }

const root = fileURLToPath(new URL("../../", import.meta.url))
const ui = resolve(root, "src/components/ui")
const names = [...componentNames, ...documentedComponentNames].sort()
const read = path => readFileSync(resolve(root, path), "utf8")
const revision = JSON.parse(read("src/demos/registry-install.json")).revision
const { dependencies, devDependencies } = JSON.parse(read("package.json"))
const paths = {
  "data-table": ["table", "checkbox", "button", "input", "dropdown-menu"],
  "date-picker": ["calendar", "popover", "button", "input", "field", "input-group"],
}

const packages = {
  "Base UI": "@base-ui/react", React: "@types/react", DayPicker: "react-day-picker",
}
const extraPackages = {
  carousel: ["embla-carousel-react"], "data-table": ["@tanstack/react-table"],
  input: ["@base-ui/react"], sonner: ["sonner"], command: ["cmdk"],
}

function origin(sym) {
  const file = sym.declarations?.at(-1)?.getSourceFile().fileName ?? ""
  const pkg = file.split("/node_modules/").at(-1).match(/^(@[^/]+\/[^/]+|[^/]+)\//)?.[1]
  if (!file.includes("/node_modules/") || !pkg) return "shadcn/ui"
  return { "@base-ui/react": "Base UI", "@types/react": "React", "class-variance-authority": "shadcn/ui", "react-day-picker": "DayPicker" }[pkg] ?? pkg
}

// A type intersection may include props the wrapper never forwards. Inspect
// the local JSX spread and literal attributes without executing the component.
function wrapper(decl) {
  const arg = decl?.parameters?.[0]?.name
  const values = {}
  if (!decl?.body || !arg || !ts.isObjectBindingPattern(arg)) return {values}
  const rest = arg.elements.find(binding => binding.dotDotDotToken)
  const keys = new Set(arg.elements.map(b => (b.propertyName ?? b.name).getText()))
  let ownsChildren = false
  let mergesClasses = false
  if (rest) {
    function inspect(node) {
      if (ts.isFunctionLike(node)) return
      if (ts.isCallExpression(node) && node.expression.getText() === "cn" &&
          node.arguments.some(arg => /\bclassName\b/.test(arg.getText()))) mergesClasses = true
      if (ts.isJsxSpreadAttribute(node) && node.expression.getText() === rest.name.getText()) {
        const element = node.parent.parent
        if (ts.isJsxOpeningElement(element) && !keys.has("children")) ownsChildren = true
        for (const attr of node.parent.properties) {
          if (attr === node) break
          if (!ts.isJsxAttribute(attr) || !attr.initializer) continue
          const name = attr.name.getText()
          if (name.startsWith("data-") || name === "className") continue
          const value = ts.isJsxExpression(attr.initializer) ? attr.initializer.expression : attr.initializer
          if (value && (ts.isStringLiteral(value) || /^(true|false|-?[\d.]+)$/.test(value.getText())))
            values[name] = value.getText()
        }
      }
      ts.forEachChild(node,inspect)
    }
    inspect(decl.body)
  }
  for (const binding of arg.elements) {
    const value = binding.initializer?.getText()
    if (value && /^(?:["'][^"']*["']|true|false|-?[\d.]+|null)$/.test(value))
      values[(binding.propertyName ?? binding.name).getText()] = value
  }
  return {values, ownsChildren, mergesClasses, only: rest ? undefined : keys}
}

function describe(sym, checker) {
  const raw = ts.displayPartsToString(sym.getDocumentationComment(checker))
  return raw.split(/\n\s*\n/)[0].replace(/\s+/g," ").replace(/\[([^\]]+)\]\([^)]+\)/g,"$1").trim()
}

// Read the Markdown distributed with the installed Base UI version. Only map
// directly exposed primitive props. Pick<> positioning options use the TS contract.
const base = new Map()
const directory = "node_modules/@base-ui/react/docs/react/components"
for (const file of readdirSync(resolve(root,directory)).filter(f => f.endsWith(".md"))) {
  const component = file.slice(0,-3).replaceAll("-","").toLowerCase()
  let target
  for (const line of read(directory + "/" + file).split("\n")) {
    const heading = line.match(/^\*\*(\w+) Props:\*\*/)
    if (heading) {
      target = {}
      base.set(component + "." + heading[1],target)
    } else if (target && line.startsWith("|")) {
      const [name,,value] = line.split(/(?<!\\)\|/).slice(1,-1).map(s => s.trim().replaceAll("`",""))
      if (/^[a-z]/.test(name) && value) target[name.replace(/\\?\*$/, "")] = value === "-" ? undefined : value
    } else if (line.trim()) target = undefined
  }
}

function getRows(signatures, file, checker, documented, part) {
  const rows = new Map()
  const direct = {
    Combobox: "combobox.Root", Select: "select.Root", Form: "form.Form",
  }
  const upstream = { ...base.get(direct[part]) }
  let variants = 0
  let note
  for (const sig of signatures) {
    const decl = sig.getDeclaration()
    const {values:local, ownsChildren, mergesClasses, only} = wrapper(decl)
    if (only) note = "This wrapper reads only the props listed below. Other inherited props are not forwarded."
    if (ownsChildren) note = "This part renders its own children."
    const signature = decl?.pos >= 0 ? decl.parameters?.[0]?.type?.getText() : undefined
    const primitive = signature?.match(/^(?:React\.ComponentProps<typeof )?(\w+)Primitive(?:\.(\w+))?(?:\.Props\b|>)/)
    if (primitive) Object.assign(upstream,base.get(primitive[1].toLowerCase() + "." + (primitive[2] ?? primitive[1])))
    const props = sig.parameters[0] && checker.getTypeOfSymbolAtLocation(sig.parameters[0],file)
    if (!props) continue
    for (const item of props.isUnion() ? props.types : [props]) {
      variants++
      for (const prop of checker.getPropertiesOfType(item)) {
        const name = prop.name
        if (name === "key" || name.startsWith("__@")) continue
        if ((only && !only.has(name)) || (ownsChildren && name === "children")) continue
        const value = checker.getTypeOfSymbolAtLocation(prop,file)
        const type = checker.typeToString(value, undefined, ts.TypeFormatFlags.NoTruncation)
          .replace(/import\("[^"]+"\)\./g, "").replace(/ \| undefined$/, "")
        if (type === "undefined" || type === "never") continue
        if (mergesClasses && name === "className" && type.includes("=>")) {
          rows.set(name, {name, types:new Set(["string"]), source:"shadcn/ui",
            description:"This wrapper merges CSS class strings with cn(). State callbacks are not forwarded."})
          continue
        }
        const prev = rows.get(name)
        const required = prop.flags & ts.SymbolFlags.Optional ? 0 : 1
        if (prev) {
          prev.types.add(type)
          prev.required += required
          continue
        }
        const tags = prop.getJsDocTags(checker)
        const tag = tags.find(s => s.name === "default" || s.name === "defaultValue")
        const initial = local[name] ?? documented?.[name] ?? upstream[name] ?? (tag && ts.displayPartsToString(tag.text))
        const source = origin(prop)
        const owner = prop.declarations?.at(-1)?.parent?.name?.text
        const common = !only && (source === "React" || (source === "recharts" && /^on[A-Z]/.test(name))) && initial == null && !Object.hasOwn(documented ?? {},name) &&
          !["children","className","style","ref","id","onChange","onClick"].includes(name) &&
          (source === "recharts" || ["HTMLAttributes","DOMAttributes","AriaAttributes","SVGAttributes"].includes(owner))
        rows.set(name, {name, types:new Set([type]), source, required, common, default:initial,
          deprecated:tags.some(s => s.name === "deprecated"), description:describe(prop,checker) || fallback(name)})
      }
    }
  }
  if (part === "Field") {
    for (const state of ["invalid","disabled"]) {
      const name = "data-" + state
      rows.set(name,{name,types:new Set(["boolean"]),source:"shadcn/ui",description:"Marks the field as " + state + " for styling."})
    }
  }
  // cmdk intersects its string defaultValue with React's more permissive HTML attribute.
  if (part === "Command") {
    rows.get("defaultValue").types = new Set(["string"])
    rows.get("filter").types = new Set(["(value: string, search: string, keywords?: string[]) => number"])
    rows.get("filter").description = "Scores a match from 0 (hidden) to 1 (best match)."
    rows.get("vimBindings").default = "true"
  }
  for (const name of Object.keys({...upstream,...documented})) {
    if (name === "children" && note) continue
    if (!rows.has(name)) throw new Error(part + " missing documented prop " + name)
  }
  const props = [], native = []
  for (const {types, required, common, deprecated, ...row} of rows.values()) {
    const entry = {...row, type:[...types].join(" | ")}
    if (required) entry.required = required === variants ? "Required" : "Conditional"
    if (deprecated) entry.deprecated = true
    if (common) native.push(entry)
    else props.push(entry)
  }
  props.sort((a,b) => Number(a.source === "React") - Number(b.source === "React") || a.name.localeCompare(b.name,"en"))
  return {props,native,note, keys:[...rows.keys()]}
}

export function generate() {
  const options = ts.parseJsonConfigFileContent(ts.readConfigFile(resolve(root, "tsconfig.json"),ts.sys.readFile).config,ts.sys,root).options
  const files = readdirSync(ui).filter(f => f.endsWith(".tsx")).map(f => resolve(ui,f))
  const form = resolve(root, "src/demos/ComposedExamples.tsx")
  const typography = ["documented", "local/documented"].flatMap(dir => {
    const demos = resolve(root, "src/demos", dir)
    return readdirSync(demos).filter(name => name.startsWith("typography-")).map(f => resolve(demos, f))
  }).sort()
  const program = ts.createProgram([...files, form, ...typography], options)
  const checker = program.getTypeChecker()
  const modules = {}
  const shared = {}
  const groupIds = new Map()
  function group(rows) {
    const key = JSON.stringify(rows)
    if (!groupIds.has(key)) {
      const id = "g" + groupIds.size
      groupIds.set(key,id)
      shared[id] = rows
    }
    return groupIds.get(key)
  }
  const expected = {}
  function collect(page, name, signatures, file) {
    const {props,native,keys,note} = getRows(signatures,file,checker,snapshot.tables[page]?.[name],name)
    expected[page] ??= {}
    modules[page] ??= []
    expected[page][name] = keys
    modules[page].push({name, props, note, ...(native.length && {group:group(native)})})
  }
  for (const path of [...files, form]) {
    const file = program.getSourceFile(path)
    const page = path === form ? "form" : path.slice(ui.length + 1,-4)
    const exports = path === form
      ? [checker.getSymbolAtLocation(file.statements.find(node =>
          ts.isImportDeclaration(node) && node.moduleSpecifier.text === "@base-ui/react/form"
        ).importClause.namedBindings.elements[0].name)]
      : checker.getExportsOfModule(checker.getSymbolAtLocation(file))
    for (const symbol of exports) {
      if (!/^[A-Z]/.test(symbol.name)) continue
      const signatures = checker.getTypeOfSymbolAtLocation(symbol, file).getCallSignatures()
      if (signatures.length) collect(page,symbol.name,signatures,file)
    }
  }
  // Typography has no wrapper. Resolve JSX types for the actual demo tags.
  const tags = new Map()
  function visit(node) {
    if (ts.isJsxOpeningElement(node) && /^[a-z]/.test(node.tagName.getText())) {
      const signature = checker.getResolvedSignature(node)
      if (signature) tags.set(node.tagName.getText(),signature)
    }
    ts.forEachChild(node,visit)
  }
  for (const file of program.getSourceFiles()) {
    if (typography.includes(file.fileName)) visit(file)
  }
  for (const [name,sig] of tags) collect("typography",name,[sig],sig.getDeclaration()?.getSourceFile() ?? program.getSourceFile(form))

  const pages = {}
  for (const name of names) {
    const parts = (paths[name] ?? [name]).flatMap(key => modules[key])
    const sources = new Set(extraPackages[name])
    for (const part of parts) {
      if (part.group && shared[part.group].some(prop => prop.source === "React")) sources.add("@types/react")
      for (const {source} of part.props) if (source !== "shadcn/ui") sources.add(packages[source] ?? source)
    }
    const versions = [...sources].sort().map(pkg => {
      const version = dependencies[pkg] ?? devDependencies[pkg]
      if (!version) throw new Error("Unpinned package " + pkg)
      return {pkg,version}
    })
    pages[name] = {url:documentation(name), revision, parts, versions}
  }
  return {pages, shared, expected}
}

export function verify({pages,shared,expected}) {
  if (snapshot.revision !== revision) throw new Error("Refresh the shadcn prop tables")
  if (Object.keys(pages).sort().join() !== names.join()) throw new Error("Catalog mismatch")
  for (const [page,table] of Object.entries(snapshot.tables)) {
    for (const name of Object.keys(table)) if (!expected[page]?.[name]) throw new Error("Missing documented part " + name)
  }
  for (const [page,data] of Object.entries(pages)) {
    const parts = Object.assign({},...(paths[page] ?? [page]).map(key => expected[key]))
    if (!data.parts.length || data.parts.length !== Object.keys(parts).length) throw new Error("Missing parts for " + page)
    for (const [name,keys] of Object.entries(parts)) {
      const part = data.parts.find(p => p.name === name)
      if (!part) throw new Error("Missing export " + name)
      const rows = [...part.props,...(shared[part.group] ?? [])]
      const props = new Set(rows.map(p => p.name))
      for (const key of keys) if (!props.has(key)) throw new Error(name + " missing " + key)
      if (rows.length !== keys.length || rows.some(p => !p.source || !p.type || !p.description))
        throw new Error("Duplicate, extra or incomplete entries for " + name)
    }
  }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const result = generate()
  verify(result)
  const dir = resolve(root,".cache/reference/v1")
  mkdirSync(dir,{recursive:true})
  for (const [name,data] of Object.entries({...result.pages,...result.shared})) {
    writeFileSync(resolve(dir,name+".json"), JSON.stringify(data))
  }
  const notices = [read("LICENSE.shadcn.md")]
  for (const pkg of ["@base-ui/react","@shadcn/react","@types/react","cmdk","react-day-picker","react-resizable-panels","recharts","sonner"]) {
    const path = resolve(root,"node_modules",pkg)
    const license = readdirSync(path).find(file => /^LICENSE(\.md)?$/i.test(file))
    notices.push(pkg + " " + (dependencies[pkg] ?? devDependencies[pkg]) + "\n" + read(resolve(path,license)))
  }
  writeFileSync(resolve(dir,"notices.txt"), notices.join("\n\n"))
  console.log("Generated references for",names.length,"pages")
}
