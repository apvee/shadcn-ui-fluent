// Temporary CSS models for the class-first architecture. The package stays untouched.
import assert from "node:assert/strict"
import { css, roles, intents, variants, prototypes, skin } from "./audit-model.mjs"

export const names = {
  type: roles.map(m => "fluent-type-" + m[1]),
  intent: Object.keys(intents).map(k => "fluent-intent-" + k),
  card: ["filled-alternative","outline","subtle"].map(k => "fluent-card-" + k),
  field: ["underline","filled-lighter","filled-darker"].map(k => "fluent-field-" + k),
  table: ["card","small","extra-small"].map(k => "fluent-table-" + k),
  custom: prototypes.map(m => m[1]),
}
export const all = Object.values(names).flat()
assert.equal(new Set(all).size, 32)
const appearance = /\[data-appearance="([\w-]+)"\]/g
const root = (sheets, scope) => Object.fromEntries(Object.entries(sheets).map(([k,v]) => [k, v.replaceAll(skin, scope)]))

// Unlike data-appearance, ComboboxInput's class already reaches the InputGroup.
// NativeSelect puts the class on the wrapper. Match only its direct select child.
function fields(source) {
  const pattern = /\[data-appearance="([\w-]+)"\](?:, \[data-appearance="([\w-]+)"\])?,\n +\[data-slot="input-group"\]:not\(\[data-appearance\]\):has\(\n +> input[^\n]+\n +\)/g
  assert.equal([...source.matchAll(pattern)].length, 3)
  return source.replace(pattern, (_, one, two) => {
    const choices = two ? ":is(.fluent-field-" + one + ", .fluent-field-" + two + ")" : ".fluent-field-" + one
    return choices + ', [data-slot="native-select-wrapper"]' + choices + ' > [data-slot="native-select"]'
  }).replace("ComboboxInput forwards data attributes to its input, while the group paints the frame.",
    "ComboboxInput styles its group. NativeSelect styles the direct child of its wrapper.")
}

export function model(kind = "compact") {
  if (kind === "stock") return css
  if (kind === "scope") return root(css, ".fluent")
  assert(["static","utility","compact","compact-utility"].includes(kind))
  const [tokens, alerts] = variants[kind === "static" || kind === "compact" ? "hybrid" : "classOnly"]
  const output = root({
    ...css,
    "fluent.generated.css": tokens,
    "feedback.css": alerts + "\n" + prototypes[0][0] + "\n",
    "focus.css": css["focus.css"] + "\n" + prototypes[1][0] + "\n",
    "fields.css": fields(css["fields.css"]),
    "surfaces.css": css["surfaces.css"].replace(appearance, ".fluent-card-$1"),
    "table.css": css["table.css"].replace(appearance, ".fluent-table-$1")
      .replaceAll(/\[data-size="(small|extra-small)"\]/g, ".fluent-table-$1"),
  }, ".fluent")
  if (kind.startsWith("compact")) {
    // Reserve numeric suffixes only. Preserve all public and accent variable names.
    const before = output["fluent.generated.css"]
    assert.doesNotMatch(before, /--nova-\d+\b/)
    const after = before.replaceAll(/--nova-f-(\d+)\b/g, "--nova-$1")
    assert.equal(after.replaceAll(/--nova-(\d+)\b/g, "--nova-f-$1"), before)
    output["fluent.generated.css"] = after
  }
  const text = Object.values(output).join("")
  assert.doesNotMatch(text, /\[data-(?:skin|intent|typography|appearance)\b/)
  for (const name of all) assert(text.includes("." + name) || text.includes("@utility " + name + " {"), name)
  return output
}
