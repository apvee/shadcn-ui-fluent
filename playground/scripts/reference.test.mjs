import { readFileSync } from "node:fs"
import ts from "typescript"
import { native, roles, utilityCases } from "../../scripts/consumer-utilities.mjs"
import { customUtilities } from "../src/reference/fluent-utilities.ts"
import { extensions, typographyClasses, typographyRoles } from "../src/reference/fluent.ts"
import test from "node:test"
import assert from "node:assert/strict"
import { generate, verify } from "./reference/generate.mjs"

const result = generate()
const { pages, shared } = result
const part = (page, name) => pages[page].parts.find(p => p.name === name)
const prop = (page, name, key) => part(page, name).props.find(p => p.name === key)

test("every page documents each public part, including inherited props", () => {
  verify(result)
  assert.equal(Object.keys(pages).length, 68)
  assert.equal(prop("card", "Card", "size").default, '"default"')
  assert.equal(prop("accordion", "Accordion", "multiple").default, "false")
  assert.equal(prop("accordion", "AccordionContent", "keepMounted").source, "Base UI")
  assert.ok(prop("accordion", "Accordion", "onValueChange").type.includes("=>"))
  assert.ok(!part("accordion", "AccordionHeader"))
  assert.ok(prop("input", "Input", "placeholder"))
  assert.ok(prop("sidebar", "Sidebar", "collapsible"))
  assert.ok(prop("command", "Command", "filter"))
  assert.ok(prop("data-table", "Table", "children"))
})

test("missing inherited props fail the coverage check", () => {
  const copy = structuredClone(pages)
  const root = copy.accordion.parts.find(p => p.name === "Accordion")
  root.props = root.props.filter(p => p.name !== "multiple")
  assert.throws(() => verify({...result, pages:copy}), /Accordion.*multiple/i)
})

test("each composition and source has its own contract", () => {
  for (const [page,data] of Object.entries(pages)) {
    assert.equal(data.url, page === "form" ? "https://base-ui.com/react/components/form"
      : page === "sonner" ? "https://sonner.emilkowal.ski/toaster"
      : "https://ui.shadcn.com/docs/components/base/" + page)
    for (const {pkg,version} of data.versions) {
      const manifest = new URL("../node_modules/" + pkg + "/package.json", import.meta.url)
      assert.equal(JSON.parse(readFileSync(manifest)).version, version, pkg)
    }
  }
  assert.ok(part("typography", "h2"))
  assert.ok(!part("data-table", "DataTable"))
  assert.equal(prop("command", "Command", "defaultValue").source, "cmdk")
  assert.equal(prop("tooltip", "TooltipProvider", "delay").default, "0")
  assert.equal(prop("field", "Field", "data-invalid").type, "boolean")
  assert.equal(prop("form", "Form", "validationMode").source, "Base UI")
  assert.ok(prop("sonner", "Toaster", "position"))
  assert.ok(prop("date-picker", "Calendar", "selected"))
  assert.ok(prop("select", "Select", "onValueChange"))
  assert.ok(prop("combobox", "Combobox", "onInputValueChange"))
  assert.ok(prop("input", "Input", "placeholder"))
  assert.ok(!prop("input","Input","render"))
  const key = part("input","Input").group
  const native = shared[key].filter(row => row.name !== "onPasteCapture")
  assert.throws(() => verify({...result, shared:{...shared, [key]:native}}), /missing onPasteCapture/)
})

const customNames = utilityCases.map(entry => entry.name)

test("every documented treatment has a real example", () => {
  assert.deepEqual(customUtilities.map(entry => entry.name).sort(), [...customNames].sort())
  for (const { name, family, target, properties, states, compatible, limitations, example } of customUtilities) {
    for (const item of [family, target, properties, states, compatible, limitations]) assert.ok(item?.length, name)
    assert.match(example, new RegExp('className="[^"]*\\b' + name + '(?= |")'), name)
    const parsed = ts.createSourceFile(name + ".tsx", example, ts.ScriptTarget.Latest)
    assert.deepEqual(parsed.parseDiagnostics.map(error => error.messageText), [], name)
  }
})

test("documentation matches the active class catalog", () => {
  assert.deepEqual([...typographyRoles].sort(), Object.keys(roles).sort())
  for (const role of typographyRoles) assert.equal(typographyClasses[role], "fluent-type-" + role)
  const read = path => readFileSync(new URL("../../" + path, import.meta.url),"utf8")
  const guides = ["README.md", "theme/README.md"].map(read)
  const css = JSON.parse(read("registry.json")).items[0].files
    .filter(({ path }) => path.endsWith(".css"))
    .map(({ path }) => read(path)).join("\n")
  assert.deepEqual(Object.keys(extensions).sort(), [
    "alert","card","combobox","data-table","input","input-group","native-select","select","table","textarea","typography",
  ])
  const names = new Set(customNames)
  for (const [name,entries] of Object.entries(extensions)) {
    const keys = new Set()
    for (const entry of entries) {
      const {target, values, example} = entry
      if (entry.kind === "structural") {
        assert.equal(entry.attribute, "data-card-selection")
        assert.ok(example.includes(entry.attribute) && css.includes("[" + entry.attribute))
        for (const guide of guides) assert.ok(guide.includes(entry.attribute))
        continue
      }
      assert.equal(entry.kind, "class")
      assert.ok(part(name,target), target)
      assert.ok(entry.axis && !keys.has(target + entry.axis))
      keys.add(target + entry.axis)
      assert.ok(values.some(value => example.includes(value)), example)
      for (const value of values) names.add(value)
    }
  }
  assert.equal(names.size, 47)
  assert.deepEqual(names, new Set([...customNames, ...native, ...Object.values(typographyClasses)]))
  for (const name of names) {
    for (const guide of guides) assert.ok(guide.includes("`" + name + "`"), name)
    assert.match(css, new RegExp("(?:\\.|@utility )" + name + "(?![\\w-])"), name)
  }
  assert.deepEqual(extensions.textarea[0].values, ["fluent-field-filled-lighter","fluent-field-filled-darker"])
  assert.match(extensions.combobox[0].description, /group/i)
  assert.match(extensions["native-select"][0].description, /wrapper/i)
  assert.deepEqual(extensions.table, extensions["data-table"])
  assert.deepEqual(extensions.card[0].values, ["fluent-card-filled-alternative","fluent-card-outline","fluent-card-subtle"])
  assert.deepEqual(extensions.table[1].values, ["fluent-table-card"])
})

test("public props respect Base Nova rendering and wrapper defaults", () => {
  for (const [page,name] of [["checkbox","Checkbox"],["switch","Switch"],["slider","Slider"]]) {
    assert.ok(!prop(page,name,"children"))
    assert.match(part(page,name).note,/own children/)
  }
  for (const name of ["ChartTooltipContent","ChartLegendContent"]) {
    assert.ok(!prop("chart",name,"onClick"))
    assert.ok(!prop("chart",name,"animationDuration"))
    assert.ok(!part("chart",name).group)
  }
  assert.ok(prop("chart","ChartTooltipContent","color"))
  assert.equal(prop("slider","Slider","thumbAlignment").default,'"edge"')
  assert.equal(prop("sidebar","SidebarTrigger","size").default,'"icon-sm"')
  assert.equal(prop("input-otp","InputOTP","spellCheck").default,"false")
  assert.equal(prop("accordion","Accordion","className").type,"string")
})
