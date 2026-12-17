# Fluent for shadcn Base Nova

**Architecture review · 17 December 2026 · Product baseline `61f2eac`**

Use **one `.fluent` ancestor** to activate the automatic theme. Use **`fluent-*` classes for every optional visual choice owned by the theme**. Keep the 64 Base Nova source files intact. A copied shadcn block and locally written JSX follow the same rules.

This is a proposal backed by isolated builds. The [current package](../../theme/README.md) still uses `data-skin="fluent"` and visual attributes. Switching to the proposed syntax requires a coordinated breaking release. No product files, releases or size limits change in this audit.

```tsx
<section className="fluent dark">
  <Button>Save</Button>
  <Alert className="fluent-intent-warning">Review unsaved changes.</Alert>
  <Table className="fluent-table-card fluent-table-small">{rows}</Table>
  <span className="fluent-type-caption-1 fluent-status-success">Saved</span>
</section>
```

The Button needs no change. The Alert and Table choose optional treatments at the call site. The custom span reuses a text role and one experimental treatment. Standard Tailwind classes remain available for layout and spacing.

## What changed after review

- **One authoring convention, two CSS mechanisms.** Of 30 named visual choices, 17 text roles use Tailwind utilities and 13 component modifiers stay in native CSS. The two additional prototypes for custom content bring the tested set to 32 names. Activation is separate. The compiler can omit the 19 unused utilities. The 13 selectors remain available without source detection.
- **The compact model passes the existing distribution limits.** It uses 23,960 gzip bytes and 19,910 Brotli bytes. Only private numeric fallback IDs get shorter. The typed generator reproduced the model with the same report and all 53 inline mappings. Keep the 467 public aliases stable.
- **The application benefits most when it uses few roles.** The fixture scanning all UI sources saved 616 gzip bytes with no class choices, 545 with two and 100 with every name detected, against 56,922 gzip bytes today. The alternative with four additional on-demand intents wins by 33 gzip bytes with zero uses. It costs more in the other two cases and exceeds both compressed distribution limits.
- **The baseline and the proposal agree on the checks performed.** Both migrated Playground copies passed 64 Chromium tests each. A separate comparison checked 163 computed-style rows per configuration under eight conditions. This does not cover every composition or guarantee accessibility.

## Review map

| Question | Evidence |
|---|---|
| What should generate code and where should a change go? | [Engine design and acceptance gates](engine-design.md) |
| What replaces each current attribute? | [Class contract, defaults and migration](visual-variants.md) |
| How do I adapt a copied block or a custom control? | [Authoring guide and two prototypes](utilities.md) |
| What does each installed file depend on? | [64-file inventory and forwarding paths](components.md) |
| Which declarations win and which states must survive? | [CSS cascade across all ten sheets](cascade.md) |
| How do providers, tokens, registry and package upgrades interact? | [Token and distribution contract](tokens.md) |
| How do I reproduce the comparisons? | [Measurements, test commands and limitations](measurements.md) |

## Scope of verification

Three independent reviews covered component composition, cascade and token delivery. The integrated checks covered the typed generator, imported CSS, compiled output, temporary app migration and browser behavior. The [68 Playground entries](../../playground/src/demos/catalog.ts) include four compositions or examples without a same-named UI source file. These are [Data Table](../../playground/src/demos/local/documented/data-table-demo.tsx), [Date Picker](../../playground/src/demos/documented/date-picker-range.tsx), [Form](../../playground/src/demos/local/extras/form.tsx) and [Typography](../../playground/src/demos/documented/typography-h4.tsx).

The release still needs synchronized consumer markup, installation guides, regenerated registry metadata, a clean package test and accessibility review. The [current baseline checks](measurements.md#project-checks-on-the-unmodified-baseline) apply to the existing release path.
