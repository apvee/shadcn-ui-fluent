# Fluent tokens and distribution

[Audit overview](README.md) · [Visual variants](visual-variants.md) · [Measurements](measurements.md) · Product baseline `61f2eac`

**The proposed release replaces `data-skin="fluent"` with the `fluent` class.** This is a breaking markup change. Keep the [single CSS import](../../theme/css/tailwind.css), automatic Base Nova styling, public token names and provider precedence. The checkout still requires the attribute. The [class model](class-model.mjs) runs only in audit fixtures.

## Activation and inheritance

| Scope | Current markup | Proposed markup |
|---|---|---|
| Standalone light | `<html data-skin="fluent">` | `<html class="fluent">` |
| Standalone dark | `<html data-skin="fluent" class="dark">` | `<html class="fluent dark">` |
| Embedded light | `<section data-skin="fluent" class="bg-background font-sans text-foreground">` | `<section class="fluent bg-background font-sans text-foreground">` |
| Nova | Omit the activation attribute | Omit `fluent`. Keep `dark` for Nova dark mode. |

Use the class on an **ancestor** of the controls. A provider can itself be that ancestor. Reserve `.fluent` for activation and check existing app classes for collisions. A child without the class still matches ancestor selectors. Compare Fluent and Nova in sibling subtrees.

The [generator](../../theme/scripts/generate-theme.ts#L34) needs three selector forms. Use `.fluent` for the light defaults, `.fluent.dark` for dark overrides and the following selector for **both** the derived palette and the 684 local declarations.

```css
:is(.fluent, .fluent .fui-FluentProvider, .fluent [data-token-boundary])
```

Changing the root attribute to a class preserves its specificity. Keep the existing `:is()` structure and relative order. Replacing the whole boundary selector with `:where()` would lower its specificity against app defaults. The boundary and automatic rules must work with zero `fluent-*` utility candidates. The current activation attribute occurs 25 times in generated CSS and 150 times across the eight handwritten sheets, including nested conditions.

### Provider and portal contract

- **Mode.** Put `dark` on the same element as `fluent` and choose the matching provider theme. An outer `.dark` can still activate [Tailwind variants](../../playground/src/index.css#L11) in a nested light section. A fresh Fluent root resets the standalone defaults. Explicit provider variables still inherit.
- **Local tokens.** Descendants inherit computed custom properties. A nested `.fui-FluentProvider` redeclares the alias chain automatically. For a manual override such as `--colorBrandBackground`, put `data-token-boundary` on the element defining that property. The marker alone supplies neither tokens nor mode. Removing it restores ordinary inheritance. Preserve `data-card-selection` on the controlling checkbox. Both markers match by presence, including the string `"false"`.
- **Portals.** Check the popup's DOM ancestry. A body portal works under a full-page Fluent root if it shares the trigger's provider and token scope. For a section or nested provider, keep the destination mounted inside that scope. [ProviderExample](../../playground/src/ProviderExample.tsx#L18) uses [PortalBoundary](../../playground/src/PortalBoundary.tsx) there. Adding `.fluent` to a detached popup can restore standalone defaults while losing the trigger's custom brand.
- **Server rendering.** The helper mounts children on the client. Keep page content and dialog triggers in the server HTML. Wrap only the popup content when appropriate. For an existing Popover, preserve its root and target the portal container directly. See the [current rendering guidance](../../README.md#server-rendering-with-nextjs-app-router).

## How a primary button gets its color

1. **Compilation.** [The inline map](../../theme/scripts/tailwind.ts#L198) gives `--color-primary` the expression `var(--primary)`. Tailwind puts that expression into `bg-primary`. Changing only `--color-primary` later cannot redirect the compiled class.
2. **Runtime.** In Fluent, [`--primary`](../../theme/css/fluent.generated.css#L1369) reads [`--fluent-colorBrandBackground`](../../theme/css/fluent.generated.css#L824). The provider's `--colorBrandBackground` wins when present. Its fallback is [#0f6cbd in light mode](../../theme/css/fluent.generated.css#L5) and [#115ea3 in dark mode](../../theme/css/fluent.generated.css#L264). Outside Fluent, the app supplies [Nova values](../../playground/src/index.css#L13).
3. **Interaction.** [Button rules](../../theme/css/actions.css#L181) assign `--nova-action-hover` from [`--nova-primary-hover`](../../theme/css/fluent.generated.css#L1421), which reads the Fluent hover token. Changing only `--colorBrandBackground` leaves hover, press and focus on their own tokens. It also changes the sidebar primary and first chart color because [all three share a source](../../theme/scripts/tailwind.ts#L10).

### Which names are safe to read?

Of the **53** [`@theme inline` names](../../theme/css/fluent.generated.css#L1525), only **nine** also appear as local declarations in the [runtime rule](../../theme/css/fluent.generated.css#L1384). They are `--font-heading` and eight radii. The other **44** comprise 32 colors, ten shadows and two fonts. In a nested Fluent section, a direct `var(--color-primary)` can retain the outer Nova value while `bg-primary` follows the provider. The [browser probe](measurements.md) compares this pair in four modes. It leaves the other 43 names untested.

In application CSS use `var(--primary)` for the semantic value, or a public `--fluent-*` alias inside the skin for a specific provider token. Prefer existing classes for scales. [`rounded-lg`](../../theme/css/fluent.generated.css#L1574) uses `var(--nova-radius-lg, var(--radius))` and [`shadow-md`](../../theme/css/fluent.generated.css#L1561) carries the full Tailwind fallback. Private `--nova-*` names can change across releases.

## Current source inventory

The [pinned dependencies](../../theme/package.json#L23) include React Theme 9.2.3 and Tailwind 4.3.5. The [generator report](../../theme/scripts/generate-theme.ts#L96) lists the token maps. Inspect the emitted CSS separately for inline expressions and typography. Counts below refer to source before app compilation.

| Source | Count | Meaning |
|---|---:|---|
| [Catalog](../../theme/scripts/fluent-tokens.ts#L14) | 467 | 459 keys common to both web themes and eight numeric z-index defaults from references. The manifest builder rejects duplicate properties and unexpected fallbacks. |
| [Boundary rule](../../theme/css/fluent.generated.css#L810) | 684 | 467 public aliases, 72 Tailwind variables, 32 semantic roles, 85 private roles and 28 font, focus, radius and shadow declarations. |
| [Palette](../../theme/scripts/tailwind.ts#L152) | 286 | 26 Fluent anchors at 500 plus 260 Oklab mixes. One [feature query](../../theme/scripts/generate-theme.ts#L83) guards the entire palette. |
| [Ordinary `@theme`](../../theme/css/fluent.generated.css#L1497) | 25 | 20 axis-specific spaces, three durations and two strokes. [Space defaults](../../theme/scripts/tailwind.ts#L228) divide px by 16 for rem. Inside Fluent the provider can supply independent X and Y values. Numeric Tailwind spacing stays intact. |
| [Typography](../../theme/scripts/generate-theme.ts#L63) | 17 rules | Four longhands per `data-typography` role in the components layer. [Oversized text, extreme weights and inset shadows](../../theme/scripts/tailwind.ts#L259) use local formulas. |

**Fallback sharing.** Of 315 tokens that vary by mode, 297 share [236 distinct light/dark pairs](../../theme/scripts/fluent-tokens.ts#L72). The remaining 18 and two invariant accents have individual names used by the [gallery](../../playground/scripts/generate-gallery-accents.ts#L23). That yields 256 light declarations and 254 dark overrides. The other 150 invariant defaults appear directly in `var()`. Sharing a fallback preserves independent provider overrides. Numeric IDs (`--nova-f-0` through `--nova-f-235`) can shift when the catalog changes.

**Usage.** Counting distinct `var()` references, including nested fallbacks, finds 191 of 467 aliases in generated values. All 467 are [public](../../README.md#L613). The eight handwritten theme sheets reference 60 of [85 private roles](../../theme/scripts/tailwind.ts#L59) in ordinary properties and 82 including custom property assignments. Of those, 35 appear in one sheet and 47 in several. The [consumer test](../../theme/scripts/theme.test.mjs#L412) reaches 85 by including Playground. Only the toast demos use [both inverted roles](../../playground/src/demos/local/extras/toast.css#L2) and [the slower duration](../../playground/src/demos/local/pages/toast-positions.css#L4). These counts include selectors that may never match.

**Renames.** A stable count can hide a removed public name. Compare key, provider property, alias, source and values against the previous release, plus all 53 inline expressions. For a provider rename, retain the public alias and try the new property, then the old property, then the default. Test the precedence of inherited and local values at nested boundaries. For a public rename, keep a one-way compatibility alias at each boundary during migration. The [cycle test](../../theme/scripts/theme.test.mjs#L178) flattens scopes, so also check computed values.

## Proposed generation and delivery

The [audit model](class-model.mjs) rewrites a copy of the current CSS. With existing IDs and after accounting for the new root, the generated prefix before typography is byte-identical. The compact model changes only the numeric fallback names in that prefix. All 17 roles retained the same property/value pairs. Those checks cover the model. The production implementation should generate the new forms at source.

**Private compaction.** For the preferred model, change [fallbackName](../../theme/scripts/fluent-tokens.ts#L92) only for numeric IDs, from `--nova-f-0…235` to `--nova-0…235`. Keep the 20 individually named accent fallbacks. Reject all-numeric role names in the [generator](../../theme/scripts/generate-theme.ts#L59). Check the full property namespace for duplicates. The [generator experiment](generator-check.mjs) confirms byte-for-byte agreement with the CSS model, identical reports and the same 53 inline declarations.

Adapt the [ID tests](../../theme/scripts/theme.test.mjs#L34) for unique consecutive numbers and add both new and old forms to the [private fallback guard](../../theme/scripts/theme.test.mjs#L375). Reject direct reads such as `var(--nova-42)` and conflicting declarations in family sheets. Add negative tests for a numeric override key and a raw fallback read. Retain the named accent and provider guards. Check both the source and final CSS since a simple count cannot detect rebinding. These production checks remain release work.

| Owner | Proposed change | How it reaches an app |
|---|---|---|
| [Typography generator](../../theme/scripts/generate-theme.ts#L63) | Keep the typed `typographyStyles` loop, name normalization and reference validation. Emit 17 top-level `@utility fluent-type-<role>` definitions scoped with `:where(.fluent) &`. Keep font family, size, weight and line height independently overridable. | Tailwind emits detected roles. With no role the element keeps its normal typography. |
| [Alert](../../theme/css/feedback.css#L175) | Replace the four intent selectors with `fluent-intent-info`, `fluent-intent-success`, `fluent-intent-warning` and `fluent-intent-error`. Preserve the existing destructive exclusion and direct icon selector. | Native CSS, always shipped. Explicit info suppresses the destructive fallback. The [alternative variable approach](engine-design.md#why-the-alert-decision-changed) is measured separately. |
| [Card](../../theme/css/surfaces.css#L11) | Use `fluent-card-outline`, `fluent-card-subtle` or `fluent-card-filled-alternative`. | Native CSS, always shipped. Omit for filled. |
| [Fields](../../theme/css/fields.css#L263) | Use `fluent-field-underline`, `fluent-field-filled-lighter` or `fluent-field-filled-darker`. | Native CSS, always shipped. Omit for outline. Multiline underline falls back to outline. |
| [Table](../../theme/css/table.css#L11) | Combine `fluent-table-card` with an optional density of `fluent-table-small` or `fluent-table-extra-small`. | Native CSS, always shipped. Omit for a flat surface and medium density. Both axes work independently. |
| [Custom treatments](utilities.md) | Optionally register `fluent-focus` in `focus.css` and `fluent-status-success` in `feedback.css`. Reuse scoped roles under the [handwritten CSS guard](../../theme/scripts/theme.test.mjs#L367). | Only detected utilities emit rules. No added global roles or stock component edits. |

Keep stock `data-slot`, prop-generated sizes and variants, native, ARIA and live state selectors intact. Change Table's caller-controlled density alone when migrating `data-size`. Check where classes land. [ComboboxInput](../../playground/src/components/ui/combobox.tsx#L56) gives its class to the group, [NativeSelect](../../playground/src/components/ui/native-select.tsx#L11) to the wrapper above the select. Table's container still needs a direct-child condition to paint the rounded surface.

### Playground migration

1. Change **both** [App roots](../../playground/src/App.tsx#L56). Toggle `fluent` and `dark` independently. Keep the existing stored preferences. Update [initial iframe detection and host synchronization](../../playground/src/usePlaygroundTheme.ts#L18) to read class membership and observe changes to `class` and `data-gallery-accent`. Missing `fluent` on a host means Nova.
2. Update the [accent generator](../../playground/scripts/generate-gallery-accents.ts#L28) and regenerate its CSS. Keep gallery metadata local. Check Teams, Office and Web in both modes. Update [Header](../../playground/src/Header.tsx#L19), [TableDensity](../../playground/src/demos/TableDensity.tsx#L13), both data-table wrappers, toast selectors and the Nova-only [table](../../playground/src/demos/local/extras/table.tsx#L22) and [progress](../../playground/src/demos/local/pages/progress-example.css) cases. A search for `data-skin` alone misses `in-data-[skin=fluent]`.
3. Give [reference metadata](../../playground/src/reference/fluent.ts) separate entries for classes and structural attributes. Update the [renderer](../../playground/src/reference/ComponentReference.tsx#L70), introduction, typography guide, provider sample and variant demos. Put complete utility names in scanned source. The computed role list alone cannot trigger compilation. Keep the full gallery map out of minimal consumer fixtures.
4. Update [theme](../../theme/scripts/theme.test.mjs#L158), [reference](../../playground/scripts/reference.test.mjs#L60), [rendering](../../playground/scripts/theme.test.mjs#L47) and [browser](../../playground/scripts/browser.test.ts#L664) checks. Cover host changes across tabs, independent spacing axes in nested light and dark roots and a live accent switch on both sides of an open dialog. Check focus return, disabled Fluent, sibling Nova and a portal outside the provider as a negative control.

## Current distribution and drift

Both source checks passed. The pre-existing [ignored output](../../.gitignore#L2) failed the final check below. Both item JSON files contained one extra blank line before [the button rule](../../theme/css/surfaces.css#L238). Removing that line in memory yielded identical contents. This finding applies to the local artifacts. See [measurements](measurements.md) for the isolated rebuild.

```sh
node theme/scripts/generate-theme.ts --report
node theme/scripts/generate-theme.ts --check
node scripts/generate.mjs --check
node scripts/check-registry.mjs
```

| Path | Verified contract and limit |
|---|---|
| [Registry](../../scripts/generate.mjs#L12) | Both items copy ten CSS files and three licenses. `theme` uses `../` for `src/index.css` or `app/globals.css`, `theme-src-app` uses `../../` for `src/app/globals.css`. Both [match all 53 inline aliases](../../scripts/install.test.mjs#L142). Review overwritten custom aliases and later duplicates. Disabling Fluent cannot restore edited source. |
| [Upgrade](../../scripts/check-upgrade.mjs#L8) | `pnpm check:upgrade <directory>` compares 13 files byte for byte. It skips extra files, the app import and inline blocks. [The conflict test](../../scripts/install.test.mjs#L106) shows a successful CLI run can leave all ten stylesheets stale. |
| [Archive](../../scripts/check-archive.mjs#L13) | Offline installation checks 15 files including README and manifest, plus the single CSS export. The app separately [merges its aliases](../../README.md#L164). |
| [CI](../../.github/workflows/ci.yml#L19) | Tests precede regeneration, followed by type checks, build, archive, Chromium and Git diff. [Install fixtures](../../scripts/github-fixture.mjs#L5) use local content. The [build](../../package.json#L12) checks registry metadata and embedded contents. |

**Migration hazard.** Both [repository](../../README.md#L69) and [package](../../theme/README.md#L69) instructions still show the `v0.9.0` order. Follow the [versioned entry point](../../theme/css/tailwind.css#L1). It loads generated values, feedback, calendar, navigation, surfaces, table, actions, focus and fields.

## Release and rollback

The local `v0.9.0` tag already contains activation, Alert intent, Card and field appearance, Table surface and density selectors. It also contains both structural markers. Its generated CSS has no `data-typography` rules. The [changelog](../../CHANGELOG.md#L3) places those in unreleased 1.0.0. Comparison against that tag confirmed the same 467 alias/provider property pairs, 32 semantic mappings and 53 inline expressions. A change to markup can still break every activated page.

1. **Coordinate a breaking release.** Inventory roots, SSR templates, variant callers, copied blocks, app CSS and tests. Verify any downstream previews. Publish the exact old-to-new mapping and defaults in the change notes, both installation guides and Playground. Keep the previous package or registry revision, app stylesheet and markup together for rollback.
2. **Rebuild both channels.** Update activation text in [the registry generator](../../scripts/generate.mjs#L51), regenerate the manifest and rebuild both JSON items. Keep the package export, registry names, paths, licenses and alias contract. Test fresh and upgraded installs in all three app layouts and from the installed archive. Check the managed files, app import and inline map separately.
3. **Compile real consumers.** Test zero, one and all detected utilities against the same class-based theme. Native hooks and automatic controls must work with zero candidates. Expect identical unused output only when adding optional registrations to an otherwise identical build. Measure distribution budgets and app CSS separately. Compare against the [complete class model](measurements.md#distribution-comparison) using the release toolchain.
4. **Deploy markup and CSS together.** Old CSS cannot activate class-only roots. New class-only CSS ignores old roots and visual attributes. If independent deployments require a temporary bridge, cover activation and every shipped variant, specify conflict precedence, measure that build and schedule removal. An Alert-only bridge cannot preserve an old app root. Roll back both sides together if checks fail.
