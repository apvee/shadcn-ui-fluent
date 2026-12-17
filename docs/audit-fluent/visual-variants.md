# Which Fluent attributes should become Tailwind classes?

[Engine design](engine-design.md) · [Reproduce the comparison](variants-check.mjs) · Product baseline `61f2eac`

**Make presentation choices through classes when the caller can reach the right element. Keep automatic Nova behavior independent of those classes.** Generate the 17 typography utilities from Fluent's existing typed source. For Alert, introduce four explicit intent utilities that supply local CSS variables to the existing automatic rule. Support the old intent attribute during a defined migration. Leave structural hooks and live state with the component that owns them.

This is a proposal backed by isolated builds. No proposed class is available in the checkout. The measured changes are independent of moving component CSS to a new generator.

## Example for an app author

```tsx
const intentClass = {
  info: "fluent-intent-info",
  success: "fluent-intent-success",
  warning: "fluent-intent-warning",
  error: "fluent-intent-error",
} as const

function Notice({ intent }: { intent: keyof typeof intentClass }) {
  return (
    <Alert className={intentClass[intent]}>
      <AlertTitle>Subscription</AlertTitle>
      <AlertDescription>Review the upcoming renewal.</AlertDescription>
    </Alert>
  )
}
```

A fixed warning needs just `<Alert className="fluent-intent-warning">…</Alert>`. A copied caller replaces conflicting amber styles with that class. An icon, an accessible name, live-region behavior and the decision about urgency remain the app's responsibility. The class changes paint only. Use `fluent-type-caption-1 font-semibold` for an independently styled caption. Use the status surface on a plain custom span when it needs to own its border and text. An Alert has its own layout, body text and icon rules.

Use one complete class name per axis. The installed `cn` retained both `fluent-intent-info` and `fluent-intent-warning` when given both. Select exactly one before merging. A literal map makes every listed class eligible for generation, even if a given runtime only displays one. A dynamically assembled string can omit all the desired CSS. Keep maps local to the variants the app actually supports.

## Attribute decisions

| Existing input | Candidate and recommendation | Why and what must be verified |
|---|---|---|
| `data-typography` | **Convert first.** Generate `fluent-type-<role>` for all 17 roles. | The [current renderer](../../theme/scripts/generate-theme.ts#L63) already iterates typed Fluent styles. Replace the selector wrapper. Keep the four longhands, local provider resolution and individual utility overrides. |
| Alert `data-intent` | **Convert in stages.** Use four `fluent-intent-*` utilities. Preserve old values during migration. | The active slot must continue to own the final background, border and icon color. Keep neutral defaults, destructive fallback and an explicit neutral override. |
| Card `data-appearance` | Evaluate `fluent-card-outline`, `fluent-card-subtle` and `fluent-card-filled-alternative` next. | [Card](../../playground/src/components/ui/card.tsx) forwards classes to the correct root. [Its stylesheet](../../theme/css/surfaces.css#L11) also tests negative conditions, focus, selection, pseudo-elements, disabled state and forced colors. Model those before comparing classes against attributes. |
| Field `data-appearance` | Candidate family `fluent-field-*`. Test each owner separately before adopting a common spelling. | [ComboboxInput](../../playground/src/components/ui/combobox.tsx#L56) puts classes on InputGroup and forwards attributes toward the input. [NativeSelect](../../playground/src/components/ui/native-select.tsx#L11) puts classes on the wrapper and attributes on the select. Preserve [group precedence and the multiline exception](../../theme/css/fields.css#L263). |
| Table `data-size` | Candidate `fluent-table-small` and `fluent-table-extra-small`. Medium remains the default. | [Table](../../playground/src/components/ui/table.tsx) receives the class. Cell metrics inherit from the table. The parent also reads density for the radius. Test headers, sort controls, separators and nested tables. |
| Table `data-appearance="card"` | Consider a scoped class in the existing parent selector. | [The scroll container](../../theme/css/table.css#L11) paints the surface. Variables set on a child cannot flow upward. A class on Table can be read via `:has(> …)`. An ordinary class selector remains in every build. Measure that cost explicitly. |
| Card and other Nova-generated `data-size`, `data-variant`, `data-slot` and `data-orientation` | Keep the supported props and automatic markup hooks. | The same attribute name may represent a caller choice on Table and a stock prop on Card. Replacing the latter would couple theme use to edits in installed code. |
| `data-skin` and `data-token-boundary` | Keep one activation and provider contract. | These control the ancestry and recomputation of the entire token graph. A root class is possible, but would still require global selectors and migration of all roots and portals. No measured pruning benefit. |
| `data-card-selection` | Keep the checkbox marker for now. | It identifies the controlling checkbox among potentially many inputs. Native checked and disabled state carry the information. A class could identify the node but would not own that state. |
| `data-state`, `data-indeterminate`, `data-disabled`, `data-invalid`, `data-checked`, `data-selected`, `data-type`, open, focus, drag and ARIA states | Keep the real state contract. | Use the control's props and events. Styling can react to state, but a presentation class alone cannot communicate or synchronize behavior. Normalize false-value semantics in the owning selector separately. |

Only typography and Alert have a measured replacement here. Other class names indicate possible directions. The [public attribute guide](../../README.md#theme-attribute-reference) and [Playground metadata](../../playground/src/reference/fluent.ts) describe the current API.

## Why Alert needs a different mechanism

Simply wrapping the current warning declarations in a Tailwind utility lost to unlayered [Alert defaults](../../theme/css/feedback.css#L175). Under normal colors the light warning changed from `#fff9f5` to `#f5f5f5`. The border also changed. A static selector in the original rule retained precedence, but that rule ships even if unused.

The successful utility prototype assigns **values** in layers and **paints** in one unlayered place. This excerpt illustrates the routing for one intent. The [executable comparison](variants-check.mjs) includes the four choices and the transition path.

```css
@layer components {
  [data-skin="fluent"] [data-slot="alert"] {
    --nova-alert-bg: var(--muted);
    --nova-alert-edge: var(--border);
    --nova-alert-icon: var(--muted-foreground);
    &.text-destructive {
      --nova-alert-bg: var(--nova-danger);
      --nova-alert-edge: var(--nova-danger-border);
      --nova-alert-icon: var(--nova-danger-foreground);
    }
  }
}

@utility fluent-intent-warning {
  &:where([data-skin="fluent"] [data-slot="alert"]) {
    --nova-alert-bg: var(--nova-warning);
    --nova-alert-edge: var(--nova-warning-border);
    --nova-alert-icon: var(--nova-warning-icon);
  }
}

[data-skin="fluent"] [data-slot="alert"] {
  background-color: var(--nova-alert-bg);
  border-color: var(--nova-alert-edge);
  color: var(--foreground);
  & > svg { color: var(--nova-alert-icon); }
}
```

1. Reset all three local values on every Alert, including nested Alerts. Keep them out of the global token boundary. The normal component layer supplies neutral and destructive defaults.
2. A detected intent utility wins over those defaults. The legacy branch in the staged experiment sets the same variables outside layers for recognized attributes. A recognized old attribute therefore wins if both APIs are accidentally present. Treat mixed usage as a migration error. Unknown input leaves the default in effect when used alone.
3. Preserve the existing automatic layout, action slot, text direction, title and description rules. Keep body text independent of icon ink. Test applications with custom layers and important styles separately.
4. For a permanent class-only API remove legacy branches after migration. Keep one table of the four intent values if emitting both forms. Generate only the repeated value declarations if justified. The design needs no source templates for unrelated components.

## What the comparison measured

Run `node docs/audit-fluent/variants-check.mjs --browser`. The shorter command without `--browser` records CSS costs. It uses the installed Vite/Tailwind production build, copies the ten theme sheets and 64 UI sources into a temporary consumer, and varies only the theme and a literal candidate list. It measures the distribution as the project test does. No JavaScript, external font or HTML bytes are included.

The browser test compares **controlled DOM fixtures** against current attribute styling, separately in normal and emulated forced colors. Each pass covers four scopes (light, dark, a nested custom boundary and skin off). For each scope there are 12 Alert nodes, including four explicit intents, unknown intent, destructive fallback and nesting. Each of the 17 text roles is tested alone, with `font-semibold` and with `text-sm font-normal leading-7 font-mono`. A complete configuration therefore compares 48 Alert color triples, 48 icon colors and 204 typography tuples per pass.

- Direct paint utilities disagreed on 21 Alert triples and 21 icons in normal colors. Forced colors masked the surface differences while 21 icon readings still differed.
- Static Alert selectors and variable-based intent utilities matched all measured Alert and icon cases. The 17 typography utilities matched the four text properties in all 204 cases per pass. The staged design passed with old Alert attributes and with new classes in separate runs.
- A separate check renders the unchanged React Alert to static markup with the amber class list from the copied example. In the staged build, the warning class matched the warning attribute in both modes. Combining the warning class with explicit `data-intent="info"` retained the neutral result. This checks one conflict pair. The [live React probe](engine-check.mjs) separately exercises the original copied Alert. Other conflicting pairs, full app interactions, assistive technology and other engines remain release checks.

### Size comparison

Each column reports gzip bytes at level 9, except the explicitly labeled Brotli column at quality 11. **None**, **two** and **all** refer to class candidates found in scanned text. Two means `fluent-intent-warning` and `fluent-type-caption-1`. The typography-only row responds to the caption alone. All includes both custom prototypes in the last three rows. The current theme has no new classes and supplies the same reference for each column.

| Design | Distribution gzip | Distribution Brotli | App none | App two | App all |
|---|---:|---:|---:|---:|---:|
| Current attributes | 23,999 | 19,968 | 57,014 | 57,014 | 57,014 |
| Only typography converted | 24,025 | 19,950 | 56,698 | 56,762 | 57,136 |
| Typography utilities and static Alert classes | 24,027 | 20,010 | 56,700 | 56,763 | 57,137 |
| 17 typography and 4 intent utilities, old forms removed | 24,096 | 20,034 | 56,658 | 56,772 | 57,263 |
| Same 21 with both previous APIs retained | 24,396 | 20,265 | 57,069 | 57,136 | 57,544 |
| 21 plus status and focus, old forms removed | 24,172 | 20,115 | 56,658 | 56,772 | 57,364 |
| **Staged** · 23 utilities, old Alert intents retained | **24,227** | **20,166** | **56,748** | **56,862** | **57,453** |
| 19 utilities and static Alert aliases with old intents | 24,128 | 20,104 | 56,721 | 56,786 | 57,229 |

**Choose according to the product objective.** For sparse use, the class-only form saves 356 gzip bytes with none and 242 with two. The staged form saves 266 and 152 respectively while preserving older Alert callers. With all 23 candidates the staged app grows by 439 bytes. Static aliases cost less than the staged utility version here, including 27 fewer bytes with zero candidates. They retain unconditional intent rules and lack the on-demand contract. Choose the staged form for a consistent Tailwind API and migration path. If size alone governs a release, compare the static alternative or keep the published Alert API while converting typography first. No option wins every column.

**Budget.** The staged design measures 191,959 source bytes and 161,832 minified. Its distribution needs at least 228 gzip and 167 Brotli bytes of savings to meet the current strict limits. These are total costs for that design. Do not add the independent two-class benchmark. Removing old support saves distribution bytes but breaks callers. Do not raise limits just to make a test green.

## Migration and falsification

1. **Validate release history.** The local tag `v0.9.0` already contains Alert intent selectors. Its generated sheet has no typography attribute rules. The [changelog](../../CHANGELOG.md#L3) lists typography under unreleased 1.0.0. This supports converting typography before freezing the new API. Verify any downstream previews before removing the draft syntax. If it has shipped, treat that removal as a breaking change too.
2. **Convert the regular family first.** Update [typography generation](../../theme/scripts/generate-theme.ts#L63), [the 17-role test](../../theme/scripts/theme.test.mjs#L158), [the guide](../../playground/src/TypographyGuide.tsx), provider sample, [reference metadata](../../playground/src/reference/fluent.ts#L36), both READMEs and change notes. Use full static class strings for the gallery. The existing computed role names alone will not trigger detection. Test the production artifact in both registry layouts and in the installed archive.
3. **Introduce Alert classes through a compatibility window.** Change [Alert rules](../../theme/css/feedback.css#L175), [dynamic examples](../../playground/src/demos/AlertIntents.tsx), [rendering tests](../../playground/scripts/theme.test.mjs#L153) and the [variant contract](../../theme/scripts/theme.test.mjs#L264). Keep role and announcement policy explicit. Verify the copied amber example through React, with a nested Alert, competing utilities, mixed input and an actual provider update. Do not restore the retired unprefixed 0.5 class names.
4. **Protect the consumer.** Prototype the remaining families one at a time. Reject an option if a component needs source edits, a parent loses geometry, a nested control inherits the wrong intent, or legitimate app utilities stop working. Keep old support until all supported paths are covered and a breaking release is explicitly scheduled. Treat class-only numbers as an end-state experiment.
5. **Compare realistic usage.** Build a consumer with the actual class maps used by the target apps. If most apps detect all 21 variants, the sparse-use saving disappears. Revisit the class strategy or choose static selectors for a small, densely used family. Publish the evidence and decide the budget independently.
