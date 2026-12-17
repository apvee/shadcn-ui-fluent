# Fluent theme engine for shadcn Base Nova

[Overview](README.md) · [Class contract](visual-variants.md) · [Measurements](measurements.md)

**Decision for review · 17 December 2026.** This revision supersedes the earlier attribute-first recommendation in `f9b956d`. It describes a proposed breaking release. All experiments use the unchanged product at `61f2eac` and isolated copies. The published package still needs its attribute API.

## Design

Activate the theme once with `.fluent`. Keep automatic styling for every installed Nova control. Use explicit `fluent-*` classes for all visual choices the theme adds to stock controls or independent markup. Preserve the existing single import, provider model, registry paths and CSS ownership. No new runtime or per-library adapter is needed.

```mermaid
flowchart TD
  A["Pinned Fluent themes, tokens and typography"] --> B["Validated token catalog and fallback pairs"]
  B --> C["Typed semantic mappings and scales"]
  C --> D["Generated CSS · scoped values and 17 text utilities"]
  C --> E["53 inline aliases for registry and app"]
  F["Eight editable CSS families"] --> G["Automatic Nova rules and 13 class modifiers"]
  F --> H["Two optional custom utilities"]
  D --> I["One tailwind.css import graph"]
  G --> I
  H --> I
  I --> J["Package and two registry layouts"]
  E --> J
  J --> K["Application Tailwind build"]
  L["Scanned app, copied source and stock controls"] --> K
  K --> M["Automatic CSS plus detected utilities"]
  M --> N["DOM scope, provider values, classes and live states"]
```

### Three separate decisions

1. **Theme build.** Validate tokens, allocate fallbacks, resolve references, generate scoped aliases and emit one utility per official text role. Deliver all definitions through the same import graph. The distribution budget includes unused definitions.
2. **App build.** Keep the automatic rules and 13 modifiers available. Emit the detected members of 17 typography utilities and two experimental custom utilities. Detection uses the scanned text. A comment or complete catalog can include a rule that never renders. A dynamically assembled class can disappear.
3. **Runtime.** The active ancestor, provider variables, classes and live state determine the result. Changing tokens or toggling `fluent` does not recompile CSS. Only a compiled utility can be activated this way. Keep portals inside the intended DOM ancestry.

## Why these boundaries

**The public interface can be entirely class-based while compilation varies by property.** Among 871 declarations in handwritten CSS, 815 are unlayered. A normal Tailwind utility can lose to an unlayered property even when it appears last in JSX. Moving every declaration into Tailwind would also affect default stock appearance, focus, invalid states, nested layout and forced colors. Keep automatic overrides in their tested positions. See the [cascade inventory](cascade.md).

| Family | Implementation | Reason |
|---|---|---|
| Activation | Ordinary `.fluent` selector on an ancestor | Works even if set by a host outside the app scan. Preserves specificity and shortens 175 scope references. |
| Text | 17 top-level `@utility` definitions from `typographyStyles` | A uniform mapping to four longhands. A detected subset is useful and individual overrides remain testable. |
| Alert | Four ordinary classes inside the Alert rule | Preserves explicit info and destructive fallback, icon ink, neutral body and geometry. No extra inherited state. |
| Card | Three ordinary classes in surface rules | Exclusions affect shadows and selection in several states. A separate utility would have to coordinate those branches. |
| Field | Three ordinary classes inside the existing slot guard | Forwarding paths differ. Invalid, focus, disabled and multiline exclusions must still win when intended. |
| Table | Three ordinary classes on Table | Density affects descendants as well as a parent container. Keep the parent condition and nested reset. |
| Independent markup | Two provisional scoped `@utility` definitions | Status and focus can be used without a slot. They reuse existing tokens and add no unconditional values. |

### Why the Alert decision changed

A direct utility setting background and border failed against automatic paint in the [controlled comparison](variants-check.mjs). Two implementations preserve the visual results.

- **Selected.** Replace the existing intent selectors in place. The error branch matches `.fluent-intent-error` or `.text-destructive:not(.fluent-intent-info, .fluent-intent-success, .fluent-intent-warning)`. Info only needs to exclude the fallback. Preserve the existing `:where()` context and the success and warning branches. No style is inferred from arbitrary amber classes.
- **Alternative.** Reset three variables per Alert in the components layer. Let detected intent utilities assign background, edge and icon variables. Keep final paint unlayered. This works even for nested Alerts if each root resets all three values. It introduces a second layer and a dependency on candidate detection.

After identical fallback compaction, the alternative saves 33 gzip bytes with no choices in the fixture. The selected model saves 18 gzip bytes with two choices and 109 with all names, relative to the alternative. With two choices the alternative still wins by 57 Brotli bytes. The alternative misses both distribution limits. Reconsider it if real bundles consistently benefit from sparse intent usage, responsive intent classes become a requirement or the size constraints change. The caller syntax stays the same.

## Generator and stylesheet ownership

| Intervention | Authoritative source | Required check |
|---|---|---|
| Provider token, mode or fallback sharing | [fluent-tokens.ts](../../theme/scripts/fluent-tokens.ts) | Preserve provider references and independent accent names. Verify collision-free private IDs. |
| Semantic role, spacing, radius, shadow or inline alias | [tailwind.ts](../../theme/scripts/tailwind.ts) | Compare all consumers, defaults, alias mappings and CSS cycles. |
| Scope, provider boundary, generated type or emission order | [generate-theme.ts](../../theme/scripts/generate-theme.ts) | Regenerate, compare the report, test alias inheritance and a small detected subset. |
| Intent, status or alert actions | [feedback.css](../../theme/css/feedback.css) | Compare neutral, destructive, explicit info, direct SVG, nesting and copied colors. |
| Card, field or Table | [surfaces.css](../../theme/css/surfaces.css), [fields.css](../../theme/css/fields.css), [table.css](../../theme/css/table.css) | Check the actual receiving node, exclusions, state order, parent conditions and forced colors. |
| Focus, actions, navigation or calendar | [focus.css](../../theme/css/focus.css), [actions.css](../../theme/css/actions.css), [navigation.css](../../theme/css/navigation.css), [calendar.css](../../theme/css/calendar.css) | Migrate scope everywhere. Preserve sizing, keyboard behavior and compound selectors. |
| Import or distribution | [tailwind.css](../../theme/css/tailwind.css), [registry generator](../../scripts/generate.mjs) | Preserve order, file list, license set and inline expressions. Rebuild both registry items and the package. |
| Caller, documentation or host synchronization | [Playground checklist](tokens.md#playground-migration) | Migrate both roots, iframe observation, SSR, gallery, portal target, reference and copied callers. |

Generate the new forms at their source. The [CSS model](class-model.mjs) intentionally uses deterministic replacements for experiments only. The [generator experiment](generator-check.mjs) independently changes a disposable copy of the typed renderer and reproduces both generated outputs. Avoid adding a production CSS rewriting stage or a second list of token values.

### Avoid a second selector generator

The [earlier comparison](engine-check.mjs) simulated generating five declarations inside Alert and chart rules through marked templates. Equal declarations produced identical shipped CSS. Two source templates would add 336 lines or 10,447 bytes before renderer and validator code. A provider change already reaches all consumers. Independent changes to link offset, chart inset or Alert body should stay local.

A single shared binding can help if two references repeatedly need to change together while another consumer of the same role must stay unchanged. Reopen generation after observing such drift. Test an intentional divergence as well. A global role change and an unrelated field fix should each require only one source edit. For a regular family like typography, one typed loop already achieves that.

## Cost and optimization

The [full comparison](measurements.md) separates scope, modifier strategy, private IDs and consumer usage. Shortening the scope saves 80 gzip bytes in the distributed graph. The complete class set using existing private IDs then reaches 24,020 gzip and 20,007 Brotli bytes. Replacing only the 236 shared private numeric names `--nova-f-<id>` with `--nova-<id>` takes the selected graph to **23,960 gzip and 19,910 Brotli**. It saves 1,538 minified bytes against the same class design. No budget increase is needed for this model.

Reserve numeric suffixes, reject collisions with private roles and prevent direct fallback use in handwritten CSS. Keep named accent fallbacks stable. Do not remove public aliases based on repository usage. Changing a private name still warrants checking copied app CSS for unsupported references. See [token invariants](tokens.md#proposed-generation-and-delivery).

The strict limits leave only 39 additional gzip bytes and 89 additional Brotli bytes before the last passing sizes. This is a narrow margin. Compression depends on declaration order and the toolchain. Remeasure the actual built release. If a necessary accessibility fix exceeds a limit, review a measured increase separately.

## Evidence from the earlier interaction study

These observations use the **attribute-based baseline** and the two prototypes adapted to that scope by [engine-check.mjs](engine-check.mjs). The equivalent proposed caller for the warning case is `<Alert className="fluent-intent-warning">`. The [new integrated comparison](class-check.mjs) and [Playground checks](playground-check.mjs) test the proposed root directly.

| Case observed | Measured result | Design consequence |
|---|---|---|
| Copied [Alert with amber classes](../../playground/src/demos/audit-upstream/alert-colors.tsx#L12) | Its background matched a plain Alert in both modes. Light `#f5f5f5` and dark `#141414`. Adding `data-intent="warning"` in the DOM produced `#fff9f5` and `#4a1e04`, matching a warning Alert. | Keep stock source intact. Set the supported intent on the caller in the copied block. Automatic styling cannot infer warning semantics from an arbitrary color. |
| Status on custom markup with `data-slot="label"` | Under a dark skin and custom provider, the ordinary status rendered `#123456` on `#daffed`. The label rendered white on the same pale surface. Moving the class onto a child restored the intended ink and surface while preserving the parent slot. | **A partial override can make text hard to read.** [The unlayered field rule](../../theme/css/fields.css#L3) wins the foreground. Apply the class to a distinct custom child. Preserve slots required by the original component. |
| Live nested token update | Alert and status backgrounds and borders followed the custom values. Alert icon, status text and a success Toast selector probe inherited the same ink. Alert body and the sibling status outside the boundary retained their prior values. | Separate a local CSS binding change from a provider update. The latter is expected to reach every matching consumer. The Toast probe exercises markup only. |
| [Copied Chart](../../playground/src/demos/audit-upstream/chart-example-legend.tsx), link and invalid Input | Setting `--strokeWidthThick: 4px` changed both outlines to 4 px. Chart offset was −4 px, link offset +2 px. The [focused Input underline](../../theme/css/fields.css#L347) was also 4 px. | Share the width token. Let each selector own geometry. Do not promise that field width stays unchanged after a provider change. |
| Forced colors and responsive-only link | The link retained its solid 4 px outline with +2 px offset under forced colors. With only `md:fluent-focus` present, the browser showed a native 1 px outline at 767 px and a solid 2 px outline at 768 px. | Assert the escaped variant, absence of the bare class and behavior on both sides of the breakpoint. Computed geometry alone cannot certify visual accessibility. |
| Scope | The status outside the Fluent skin stayed transparent. An inner `data-skin="nova"` element still matched the outer Fluent ancestor. Removing the outer skin disabled the status treatment. | Use sibling roots for isolation. A nested boundary recomputes tokens, it does not cancel ancestor selectors. |

## Release gates

1. **Freeze the contracts.** Compare all pinned hashes, public aliases and inline mappings with the baseline. Check the [32 literal names and defaults](visual-variants.md). Audit pre-existing uses of `.fluent` and private variables in target apps.
2. **Migrate in one coordinated release.** Update generated and handwritten selectors, consumers and both installation channels together. Preserve stock markup, state signals and structural attributes. Pin older apps to the previous version until migrated.
3. **Test independent outputs.** Rebuild the graph and isolated apps with no names, a few names and all names. Assert emitted selectors, normal and forced-color parity, provider switches and sibling isolation. Keep test sources and example catalogs outside minimal consumer scans.
4. **Review known risks separately.** Characterize slot loss, unrelated label and menu matches, disabled presence tests and direct alias resolution. Validate keyboard access, clipping, zoom and contrast for custom additions. Do not hide existing defects by bundling unrelated corrections into the migration.
5. **Validate the deliverable.** Run the real release build, upgraded and fresh registry installs, archive test and browser suite on the migrated product. Compare managed files and app-level imports independently. Roll back the package, CSS and markup together. The disposable models do not replace these gates.
