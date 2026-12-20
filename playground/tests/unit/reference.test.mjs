import { readFileSync } from "node:fs"
import test from "node:test"
import assert from "node:assert/strict"
import { generate, verify } from "../../scripts/reference/generate.mjs"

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
      const manifest = new URL("../../node_modules/" + pkg + "/package.json", import.meta.url)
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
