# Fluent visual classes and migration

[Overview](README.md) · [Engine](engine-design.md) · [Selector details](cascade.md) · [Measured trade-offs](measurements.md)

**Proposed breaking change.** The current checkout understands the attributes in the first column. The class model uses the second column exclusively. Apply these edits to app roots, callers and editable copied source. Preserve the installed Nova files.

## Activation and modifiers

| Current input | Proposed class | Where and when |
|---|---|---|
| `data-skin="fluent"` | `fluent` | On an ancestor. Put `dark` on the same element for dark defaults. |
| No activation or a Nova root | Omit `fluent` | Use a sibling outside any active root. No nested reset or `nova` class. |
| Alert `data-intent="info"` | `fluent-intent-info` | Neutral even with `variant="destructive"`. |
| Alert `data-intent="success"` | `fluent-intent-success` | Success surface, edge and icon. |
| Alert `data-intent="warning"` | `fluent-intent-warning` | Warning surface and edge with distinct warning icon ink. |
| Alert `data-intent="error"` | `fluent-intent-error` | Explicit error. Omitting intent gives error only for the destructive fallback. |
| Card `data-appearance="filled-alternative"` | `fluent-card-filled-alternative` | Card root. Default filled needs no modifier. |
| Card `data-appearance="outline"` | `fluent-card-outline` | Card root. Preserve the outline and selection border interaction. |
| Card `data-appearance="subtle"` | `fluent-card-subtle` | Card root. Preserve state-specific shadows. |
| Field `data-appearance="underline"` | `fluent-field-underline` | Single-line controls only. Omit for outline. |
| Field `data-appearance="filled-lighter"` | `fluent-field-filled-lighter` | Supported field frame, including multiline. |
| Field `data-appearance="filled-darker"` | `fluent-field-filled-darker` | Same targets. Check disabled and invalid states. |
| Table `data-appearance="card"` | `fluent-table-card` | On Table. Its scroll container paints the surface. Omit for flat. |
| Table `data-size="small"` | `fluent-table-small` | On Table. Minimum cell height 34 px. |
| Table `data-size="extra-small"` | `fluent-table-extra-small` | Minimum 24 px. Omit density for medium, 44 px. |

These **13 modifiers** keep their existing selector positions and state logic. Only the activation scope is global to the subtree. Each modifier applies to the matching component. There is no need for a class that just restates a default. Explicit info has distinct behavior and stays public.

Apply field choices through `className` on Input, Textarea, InputGroup, ComboboxInput, NativeSelect or SelectTrigger as appropriate. ComboboxInput forwards the class to InputGroup. NativeSelect puts it above the select. Keep the [wrapper-to-child selector](cascade.md#ordinary-classes-for-card-fields-and-table) for that case. Apply a group choice once, on the frame. The underline exclusion also covers a group containing a direct textarea.

## Text and custom markup

Replace each `data-typography` value with its literal class. Omit the class for inherited or component-defined typography. These 17 registered utilities set family, size, weight and line height. Keep tracking and other font features independent.

| Current role | Proposed class |
|---|---|
| `body-1` | `fluent-type-body-1` |
| `body-1-strong` | `fluent-type-body-1-strong` |
| `body-1-stronger` | `fluent-type-body-1-stronger` |
| `body-2` | `fluent-type-body-2` |
| `caption-1` | `fluent-type-caption-1` |
| `caption-1-strong` | `fluent-type-caption-1-strong` |
| `caption-1-stronger` | `fluent-type-caption-1-stronger` |
| `caption-2` | `fluent-type-caption-2` |
| `caption-2-strong` | `fluent-type-caption-2-strong` |
| `subtitle-1` | `fluent-type-subtitle-1` |
| `subtitle-2` | `fluent-type-subtitle-2` |
| `subtitle-2-stronger` | `fluent-type-subtitle-2-stronger` |
| `title-1` | `fluent-type-title-1` |
| `title-2` | `fluent-type-title-2` |
| `title-3` | `fluent-type-title-3` |
| `large-title` | `fluent-type-large-title` |
| `display` | `fluent-type-display` |

Two [experimental utilities](utilities.md#two-pilot-utilities) extend the set to 32. Use `fluent-status-success` for a custom status surface and `fluent-focus` for keyboard focus on a focusable custom element. Neither has a legacy attribute. Verify contrast and clipping before promoting either.

## Choosing values at runtime

```tsx
const intentClass = {
  info: "fluent-intent-info",
  warning: "fluent-intent-warning",
  success: "fluent-intent-success",
  error: "fluent-intent-error",
} as const

const textClass = {
  title: "fluent-type-title-2",
  detail: "fluent-type-caption-1",
} as const

function Notice({ intent, text }: {
  intent?: keyof typeof intentClass
  text: keyof typeof textClass
}) {
  return (
    <Alert className={intent && intentClass[intent]}>
      <span className={textClass[text]}>Review the latest changes.</span>
    </Alert>
  )
}
```

Choose one member per axis before merging classes. Order in JSX cannot settle a CSS tie. Table surface and density may coexist. Validate values from external data. Avoid constructing a utility with `"fluent-type-" + role`. Both literal roles in the map can compile even if only one renders. Keep maps local to the app's supported choices. Only registered utilities support Tailwind variants through this design. Do not promise `md:fluent-table-small` or `hover:fluent-intent-warning`.

## Keep state and structure intact

- Preserve Nova's `data-slot`, prop-generated `data-size` and `data-variant`, orientation and component state. Only Table's caller-supplied density changes here. Twelve other UI sources emit `data-size`.
- Keep `data-card-selection` on the controlling native checkbox and `data-token-boundary` on the element introducing provider values. Both are structural presence tests. Omit when unused. The string `"false"` still matches.
- Preserve `disabled`, `checked`, `aria-invalid`, `aria-selected`, `data-state` and the rest of the interaction contract. Keep the existing semantic props for destructive variants, size and selection. Avoid fabricated slots on custom elements.
- The Playground's accent picker selects variable presets. Its `data-gallery-accent` is local metadata. A demo-only inverted toast appearance becomes a local class in the fixture. Neither adds a public theme option.

## Transition

The [release comparison](tokens.md#release-and-rollback) shows that the root and component variants existed in `v0.9.0`. Text roles are unreleased in this checkout. Deploy new markup, compiled CSS, server templates, portal containers and examples together. Check both app roots, embedded previews, class observers, stored preferences, CSS selectors, embedded Tailwind variants, CLI help and reference metadata. Search for `skin=` as well as `data-skin`.

Avoid permanent aliases. For independently released consumers, pin the previous theme until each can migrate. If simultaneous old and new markup is essential, test a separately costed, time-limited compatibility build covering activation and every published family. The [historical Alert experiment](variants-check.mjs) only demonstrates precedence for one family under the old root. A mixed document can otherwise look partially themed. Roll back the CSS and callers together.
