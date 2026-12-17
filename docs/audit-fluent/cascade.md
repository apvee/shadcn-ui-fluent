# CSS cascade and Base Nova compatibility

[Audit overview](README.md) · Source review at `61f2eac`

**Keep Base Nova component source unchanged.** The proposed API activates automatic styling with `.fluent` on an ancestor. Callers add classes for optional visual choices. Slots, native controls, ARIA and component state still drive interaction. The [variant study](visual-variants.md) and [custom utility pilot](utilities.md) describe experiments. The source links and [counts](#source-measurements) below describe the attribute-based baseline.

**Correct the upgrade instructions first.** Both the [root guide](../../README.md#L69) and the [package guide](../../theme/README.md#L69) put surfaces third and table last. The [entry point](../../theme/css/tailwind.css#L1) imports generated → feedback → calendar → navigation → surfaces → table → actions → focus → fields. Keep that order and check the guides against it in CI. Source order can decide ties.

## Where app utilities lose

Of 871 style declarations in the eight handwritten files, **815 (93.6%) are unlayered**, including custom properties. For the same element and property, normal unlayered author rules beat normal Tailwind rules in layers before specificity matters. The count measures exposure to overrides. Actual conflicts depend on the element and property. For example, the [nested button width](../../theme/css/actions.css#L392) has specificity 0,10,0 but sits in `components`, so a width utility can win. The [field surface](../../theme/css/fields.css#L198) scores only 0,1,0 yet can override layered background, border, color and shadow utilities.

Keep the existing extensions of [px-2.5](../../theme/css/actions.css#L449) and [p-4, flex and grid](../../theme/css/surfaces.css#L255) working with stock class names. Pin their behavior with directional padding, `gap-y-*`, `md:flex` and `grid!` before changing Tailwind versions. Check an outer focus outline for clipping against the inset outlines on [sidebar buttons](../../theme/css/actions.css#L104) and [table cells](../../theme/css/table.css#L93).

## Selector migration

The [class model](class-model.mjs) builds these target selectors in memory. Removing published attributes breaks existing callers. If supporting both forms temporarily, keep each alias inside the same scope and slot, test each form in isolation and reject conflicting inputs in examples. Select one complete class string per choice before calling `cn()`. Class order in JSX cannot settle a CSS tie. Table surface and density are independent choices.

### Activation and automatic rules

Change [the generator's scope](../../theme/scripts/generate-theme.ts#L34) and all eight handwritten sheets together. Replace `[data-skin="fluent"]` with `.fluent` in every position, including inside existing `:where()` guards, nested rules and media queries. Regenerate the sheet. Use `.fluent.dark` for dark fallbacks and `:is(.fluent, .fluent .fui-FluentProvider, .fluent [data-token-boundary])` for both [derived colors](../../theme/css/fluent.generated.css#L520) and [aliases](../../theme/css/fluent.generated.css#L810). The boundary still scores 0,2,0. Wrapping it in `:where()` would drop that to zero.

Move the activation class with the app or provider root, including initial server markup. Keep portal destinations inside the active scope and provider. Removing a nested class cannot cancel an outer scope. Test a sibling with no active ancestor and check for existing unrelated uses of `.fluent`. Preserve `data-slot`, stock `data-size`, `data-variant`, orientation, native and ARIA states and Base UI state attributes. Among size selectors, only the caller's Table density changes syntax.

### Typography and Alert

- **Typography.** Replace the [generated components block](../../theme/scripts/generate-theme.ts#L91) with 17 top-level `@utility fluent-type-<role>` definitions. Map each old `[data-typography="<role>"]` value verbatim. Put the four existing longhands in `:where(.fluent) &` for each utility. Omission leaves type unchanged. Check `fluent-type-caption-1 font-semibold` and individual size, leading and family overrides in compiled CSS. The scope adds zero specificity and the role moves into the utilities layer.
- **Alert.** Map `data-intent` values to `fluent-intent-info`, `fluent-intent-success`, `fluent-intent-warning` and `fluent-intent-error`. Keep all four as ordinary classes in the [unlayered Alert rule](../../theme/css/feedback.css#L175). Replace each attribute inside the existing branch, including the three exclusions on the destructive fallback. Omission selects that fallback or neutral. Explicit info restores neutral even on destructive Alerts. Preserve direct SVG color, body ink, geometry and actions.
- **Alternative tested.** The [variable approach](audit-model.mjs#L35) resets background, edge and icon variables at each Alert in the components layer. Detected utilities override those values while unlayered rules paint them. Moving only paint into layered utilities fails against the default. The [comparison](measurements.md) favors the simpler selector model for the combined distribution and common usage cases.

### Ordinary classes for Card, fields and Table

Keep these nine hooks in the existing family rules. They ship even when unused. A class and an attribute each score 0,1,0 in the same position. Moving a match outside a zero-specificity guard, changing a parent selector list or moving a declaration across layers can still change the winner.

**[Card](../../theme/css/surfaces.css#L11).** On [the Card root](../../playground/src/components/ui/card.tsx#L10), replace all 16 appearance tests, including exclusions, with the corresponding `.fluent-card-filled-alternative`, `.fluent-card-outline` or `.fluent-card-subtle`. Omit the class for filled. Keep the shadow guard intact.

```css
.fluent [data-slot="card"]:is(
  .ring-1.ring-foreground\/10, .fluent-card-filled-alternative
):not(:focus-visible, .fluent-card-outline, .fluent-card-subtle):where(:not(:has([data-card-selection]:disabled))) {
  box-shadow: var(--nova-shadow-sm);
  /* Keep the nested hover rule here. */
}
```

Update the nested `&.fluent-card-…` branches for hover, press, selection and disabled styling, plus the outline test before `::after`. Keep the [positioned Card and marked native checkbox](../../README.md#L430). Check an ordinary checkbox, checked, disabled while checked, direct anchor hover, focus and forced-color selection borders on all four surfaces. A descendant marker in a nested Card can also match its ancestor's `:has()`. Test that separately before narrowing the selector.

**[Fields](../../theme/css/fields.css#L259).** Map `data-appearance` values to `.fluent-field-underline`, `.fluent-field-filled-lighter` and `.fluent-field-filled-darker`. Omission means outline. Match the class on Input, Textarea, InputGroup or SelectTrigger within the existing appearance slot list. [ComboboxInput](../../playground/src/components/ui/combobox.tsx#L62) puts the class directly on InputGroup. [NativeSelect](../../playground/src/components/ui/native-select.tsx#L15) puts it on the wrapper, while the select paints the field. For example, inside the existing slot guard use the following underline selector.

```css
&:where(
  .fluent-field-underline,
  [data-slot="native-select-wrapper"].fluent-field-underline > [data-slot="native-select"]
):where(:not([data-slot="textarea"], [data-slot="input-group"]:has(> textarea))) {
  /* Keep the existing underline declarations. */
}
```

Use the same direct-child pattern for the darker background and for **both** filled strokes in `@media (forced-colors: none)`. Keep hover and focus before appearance, invalid and disabled after it. This keeps the field at 0,1,0 and lets later state declarations win ties. Leave chips, OTP and Questionnaire outside the appearance list.

During coexistence, keep each old Combobox child lookup under `[data-slot="input-group"]:not([data-appearance], .fluent-field-underline, .fluent-field-filled-lighter, .fluent-field-filled-darker):has(> input[role="combobox"][data-slot="input-group-control"][data-appearance="…"])` inside `:where()`. Any group attribute, even empty, or a supported group class blocks the child fallback. Remove those three lookups with the old API. Retain the independent child checks for focus, validation, disabled and multiline controls.

**[Table](../../theme/css/table.css#L11).** Apply both choices to [the table element](../../playground/src/components/ui/table.tsx#L12). Replace `[data-appearance="card"]` with `.fluent-table-card`. Keep the surface on `.fluent [data-slot="table-container"]:has(> [data-slot="table"].fluent-table-card)`. Variables on the child cannot supply a parent radius. Replace Table's `[data-size="small"]` and `[data-size="extra-small"]` in **both** locations.

| Class on Table | Nested under the container surface | Nested under the table slot | Cell minimum / card radius |
|---|---|---|---|
| Omitted | Base rule | Base rule | 44 px / `--radius-xl` |
| `fluent-table-small` | `&:has(> [data-slot="table"].fluent-table-small)` | `&.fluent-table-small` | 34 px / `--radius-lg` |
| `fluent-table-extra-small` | `&:has(> [data-slot="table"].fluent-table-extra-small)` | `&.fluent-table-extra-small` | 24 px / `--radius-sm` |

Omitting both gives a flat, medium table. Keep each table's local height, stroke and type defaults so a nested table resets inherited density. Check both surfaces at all three densities, including extra-small separators, sorted headers and checkbox rows. Preserve `data-state="selected"` and `aria-selected="true"` on the row. A checkbox alone does not select it.

### Optimization checks

Changing just the 175 scope references to `.fluent` saved **2,275 source bytes, 1,941 minified, 80 gzip and 63 Brotli** across the nine imported sheets. These savings come from shorter selectors. The nine classes for Card, fields and Table and the four ordinary intent classes remain present even with zero utility candidates. Measure the combined package separately because compression changes when nearby rules change. For the consumer, compare no detected classes, a small literal selection and all classes. Verify the emitted selectors and computed styles after production optimization, especially `:where()`, nested `&`, direct children and media queries. Flattening a grouped selector can change its specificity.

Reproduce the isolated comparison at the repository root with the audit scripts and the `61f2eac` product files. This follows the [distribution test](../../theme/scripts/theme.test.mjs#L217) in import order. Node 22.24.0 produced 189,956 / 159,807 / 23,999 / 19,968 bytes for stock and 187,681 / 157,866 / 23,919 / 19,905 for the scope change alone, in the order above.

```sh
node --input-type=module - <<'NODE'
import { model } from "./docs/audit-fluent/class-model.mjs"
import { files, sizes, transform } from "./docs/audit-fluent/audit-model.mjs"
for (const kind of ["stock", "scope"]) {
  const sheets = model(kind)
  const source = files.map(file => sheets[file]).join("")
  const { code } = transform({ filename:"tailwind.css", code:Buffer.from(source), minify:true })
  console.log(kind, Buffer.byteLength(source), ...sizes(code))
}
NODE
```

## Risks and regression checks

The following checks follow from the selectors. They do not establish browser coverage or accessibility compliance. Compare the same markup with Fluent enabled and disabled, in light and dark modes.

| Case | What to verify |
|---|---|
| [Large Button](../../playground/src/components/ui/button.tsx#L26) | With `w-full md:h-12`, width can change but the surviving `h-9` triggers [40 px outside layers](../../theme/css/actions.css#L435). Replacing `h-9` with `h-12` through `cn()` also removes the [large text match](../../theme/css/actions.css#L420). Compare both cases above the breakpoint. |
| [Dialog](../../theme/css/surfaces.css#L172) | Replacing [p-4](../../playground/src/components/ui/dialog.tsx#L54) with `p-6` removes the title clearance rule too. Keeping `p-4` and adding `md:p-6` retains the unlayered padding override. Check long titles against the close button in both directions. |
| [Table geometry](../../theme/css/table.css#L3) | Cell height allows `h-24`. [Cell padding and checkbox width](../../theme/css/table.css#L79) override `px-6` and `w-20`. Check every density and [sort icons](../../theme/css/table.css#L110) with and without an explicit icon size. |
| [Row selection](../../theme/css/table.css#L52) | Selection wins the 0,4,0 tie with hover and expansion. Pressed button/link rows score 0,6,0. Opening any nested menu with `aria-expanded="true"` also matches the expansion rule. Test that separately from expanding the row. [Sort buttons](../../theme/css/table.css#L123) exclude only native disabled controls. Check keyboard focus with `aria-disabled`. |
| [Menu items](../../theme/css/actions.css#L280) | A bare `role="menuitem"` inside the skin receives [shared hover](../../theme/css/actions.css#L319) without any Nova slot. Test an unrelated item with `hover:bg-destructive` alongside stock menus before narrowing these selectors to Nova markup. |
| Boolean attributes | [Primary Button](../../theme/css/actions.css#L257) treats `data-disabled="false"` as disabled but [shared hover](../../theme/css/actions.css#L326) allows it. Switch excludes `data-checked="false"` from [checked fill](../../theme/css/fields.css#L416) yet [moves the thumb](../../theme/css/fields.css#L532). Test absent, empty, true and false values on copied controls. |
| [Tabs](../../theme/css/navigation.css#L109) | Hovered active text scores 0,5,0 against 0,4,0 for disabled text. [Nova suppresses pointer events](../../playground/src/components/ui/tabs.tsx#L58). Test a customized disabled trigger that still receives hover and compare its [line indicator](../../theme/css/navigation.css#L7). |
| [Field focus](../../theme/css/fields.css#L236) | [Disabled follows invalid](../../theme/css/fields.css#L306), replacing the stroke while leaving the invalid ring variable. [Shared focus](../../theme/css/focus.css#L12) skips even `data-invalid="false"`. Check Tab, error, disable and re-enable on Input, InputGroup and OTP. Inspect the [gradient underline](../../theme/css/fields.css#L330), shadow and outline separately. |
| Forced colors | [Calendar focus](../../theme/css/calendar.css#L111) replaces the selected outline with a dashed one. Compare focused selected and unselected dates. Check [focus-within and descendant focus](../../theme/css/focus.css#L65) alongside existing [slider](../../playground/scripts/browser.test.ts#L635) and [mixed checkbox](../../playground/scripts/browser.test.ts#L1178) tests. |
| Reduced motion | [Indeterminate Progress](../../theme/css/feedback.css#L33) still pulses and [Spinner](../../theme/css/feedback.css#L120) still rotates. Extend the [determinate Progress and Skeleton test](../../playground/scripts/browser.test.ts#L463) to cover these choices. |
| RTL | [ButtonGroup](../../theme/css/actions.css#L15) uses the only `!important` to mirror [Nova’s last corner](../../playground/src/components/ui/button-group.tsx#L14). An inner LTR subtree still matches `[dir="rtl"] *`. Test corners, shared borders, [pagination and breadcrumbs](../../theme/css/navigation.css#L211), [sidebar](../../theme/css/actions.css#L60) and [table headings](../../theme/css/table.css#L105) with nested directions in production CSS. |

## Source measurements

| File | Rules | Branches | Nested | Depth | `:has` | `[class` | Max specificity · line | Unlayered | components | utilities | @utility | !important |
|---|---:|---:|---:|---:|---:|---:|---|---:|---:|---:|---:|---:|
| [actions](../../theme/css/actions.css#L392) | 117 | 120 | 86 | 4 | 3 | 11 | 0,10,0 · 392 | 196 | 7 | 9 | 6 | 1 |
| [calendar](../../theme/css/calendar.css#L66) | 26 | 28 | 22 | 3 | 2 | 0 | 0,6,2 · 66 | 46 | 0 | 0 | 0 | 0 |
| [feedback](../../theme/css/feedback.css#L114) | 43 | 43 | 29 | 3 | 3 | 0 | 0,6,1 · 114 | 80 | 0 | 0 | 0 | 0 |
| [fields](../../theme/css/fields.css#L49) | 111 | 126 | 99 | 4 | 19 | 10 | 0,9,0 · 49 | 209 | 0 | 0 | 0 | 0 |
| [fluent.generated](../../theme/css/fluent.generated.css#L262) | 21 | 21 | 0 | 1 | 0 | 0 | 0,2,0 · 262 | 1480 | 68 | 0 | 0 | 0 |
| [focus](../../theme/css/focus.css#L1) | 14 | 14 | 7 | 2 | 3 | 1 | 0,5,1 · 1 | 20 | 0 | 0 | 0 | 0 |
| [navigation](../../theme/css/navigation.css#L226) | 73 | 75 | 49 | 4 | 2 | 5 | 0,8,2 · 226 | 77 | 5 | 0 | 0 | 0 |
| [surfaces](../../theme/css/surfaces.css#L188) | 112 | 114 | 64 | 4 | 13 | 13 | 0,9,0 · 188 | 120 | 21 | 0 | 6 | 0 |
| [table](../../theme/css/table.css#L116) | 30 | 31 | 21 | 4 | 6 | 2 | 0,8,2 · 116 | 67 | 2 | 0 | 0 | 0 |
| [tailwind](../../theme/css/tailwind.css#L1) | 0 | 0 | 0 | 0 | 0 | 0 | — | 0 | 0 | 0 | 0 | 0 |
| **Eight handwritten files** | **526** | **551** | **377** | **4** | **51** | **42** | **0,10,0** | **815** | **35** | **9** | **12** | **1** |

Rules include containers without direct declarations. Branches count outer selector lists before expanding nesting or functional pseudo-classes. Depth starts at one and counts selector ancestors through media queries. `:has` and `[class` count rules containing each literal fragment locally. The last five columns count declarations, with `!important` already included in its layer. The four `@utility` definitions contain 12 declarations before compilation. The counts exclude `@theme`, `@keyframes` and `@property`.

Specificity counts IDs, classes/attributes/pseudo-classes, then types/pseudo-elements. Each `&` takes the highest specificity in the parent selector list. Each `:is`, `:not` and `:has` takes the highest specificity in its argument list. `:where` contributes zero.

## Reproduce the counts

Run at the repository root with the locked pnpm dependencies installed. The script reads Git directly and prints the table columns with separate score and line fields. This revision has no selector IDs and both `:nth-*` expressions use `1 of [data-slot]`. The score is 100 × the second specificity component plus the third. The script assumes one base class per `@utility` and does not expand Tailwind variants.

```sh
node - <<'NODE'
const css = require("postcss")
const parse = require("./node_modules/.pnpm/postcss-selector-parser@7.2.1/node_modules/postcss-selector-parser")()
const git = (...args) => require("node:child_process").execFileSync("git", args, {encoding:"utf8"}).trim()
const score = (list, parent) => Math.max(...list.map(s => s.nodes.reduce((v,n) => {
  if (n.type === "nesting") return v + parent
  if (n.type === "tag" || (n.type === "pseudo" && n.value.startsWith("::"))) return v + 1
  if (["class","attribute"].includes(n.type)) return v + 100
  if (n.type !== "pseudo" || n.value === ":where") return v
  if ([":is",":not",":has"].includes(n.value)) return v + score(n.nodes,parent)
  return v + (n.value.startsWith(":nth-") ? 200 : 100)
},0)))
for (const path of git("ls-tree","-r","--name-only","61f2eac","theme/css").split("\n")) {
  let R=0,S=0,N=0,D=0,H=0,K=0,I=0,M=0,L=0
  const d={free:0,components:0,utilities:0,utility:0}
  function visit(node,layer="free",depth=0,parent=0) {
    if (node.type==="atrule") {
      if (["theme","keyframes","property"].includes(node.name)) return
      if (node.name==="layer") layer=node.params
      if (node.name==="utility") { layer="utility"; parent=100 }
    }
    if (node.type==="rule") {
      const ast=parse.astSync(node.selector)
      R++; S+=ast.nodes.length; N+=Number(depth>0); D=Math.max(D,++depth)
      H+=Number(node.selector.includes(":has(")); K+=Number(node.selector.includes("[class"))
      parent=score(ast.nodes,parent)
      if (parent>M) { M=parent; L=node.source.start.line }
    }
    if (node.type==="decl") { d[layer]++; I+=Number(node.important || false) }
    node.nodes?.forEach(n=>visit(n,layer,depth,parent))
  }
  visit(css.parse(git("show","61f2eac:"+path)))
  console.log(path,R,S,N,D,H,K,M,L,...Object.values(d),I)
}
NODE
```
