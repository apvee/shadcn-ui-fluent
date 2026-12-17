# Verification and CSS cost

[Overview](README.md) · [Engine](engine-design.md) · [Class contract](visual-variants.md)

**Preferred model · `compact`.** The typed generator reproduces the proposed CSS. The selected graph passes all four size limits, the compiled consumer includes only detected registered utilities, and both migrated Playground copies passed 64 Chromium tests each. All edits to product code for these tests are temporary.

Environment on December 17, 2026 · commit `61f2eac` · macOS arm64 · Node 22.20.0 · pnpm 10.33.4 · Tailwind CSS and Vite plugin 4.3.5 · Vite 8.4.2 · Lightning CSS 1.33.0 · Playwright 1.60.0 · Chromium 148.0.7778.96.

## Reproduce the class review

Use the repository root, locked dependencies and the Chromium build installed for Playwright. Keep product sources clean. The Playground fixture extracts `HEAD`, while the measurement model reads working tree CSS. The product at the audit revision matches `61f2eac`.

```sh
node docs/audit-fluent/generator-check.mjs
node docs/audit-fluent/class-check.mjs --browser
node docs/audit-fluent/playground-check.mjs --compact
node docs/audit-fluent/playground-check.mjs
```

- [generator-check](generator-check.mjs) copies the original typed generator. It first verifies the current CSS. It modifies the renderer in the copy, regenerates and checks the result with and without shorter private IDs. Both generated sheets equal the independent [CSS model](class-model.mjs). Both reports match the baseline exactly. All 467 public aliases, 32 semantic mappings and the 53 inline declarations are preserved.
- [class-check](class-check.mjs) uses the [shared inputs](audit-model.mjs), all 64 UI sources, one minimal candidate list and the Playground's CSS foundation. It checks all 32 names against the migration table and compares 213 source, slot and sheet matches with the baseline. It disables implicit scanning and removes gallery, fonts and unrelated scan paths. The two optional [pilot definitions](pilot.css) are inserted directly in their family sheets. Omit `--browser` for the build comparisons alone.
- [playground-check](playground-check.mjs) copies the actual app, checks all 64 UI SHA-256 hashes, patches the copied CSS graph and consumer sites, adapts the test locators and class toggles, generates references, builds with Vite and runs the existing Chromium tests. It uses the copied graph explicitly to avoid accidentally testing the installed attribute theme. The default tests `utility`. The `--compact` switch tests the recommendation.
- Both browser scripts use temporary files and installed dependencies. The fixtures do not modify product source, generate publishable archives or test a complete migration of prose, reference metadata and production source validators.

## Distribution comparison

Measure the nine imported sheets in [entry order](../../theme/css/tailwind.css) before Tailwind selects utilities. The tenth file is the import entry. Use the same Lightning CSS minification, gzip level 9 and Brotli quality 11 as the [repository budget](../../theme/scripts/theme.test.mjs#L217). Counts are bytes. Equality with a limit fails.

| Model | Source | Minified | Gzip | Brotli | Result |
|---|---:|---:|---:|---:|---|
| Exclusive limits | 200,000 | 175,000 | 24,000 | 20,000 | All four required |
| `stock` · current attributes | 189,956 | 159,807 | 23,999 | 19,968 | Pass |
| `scope` · activation only | 187,681 | 157,866 | 23,919 | 19,905 | Pass, incomplete API |
| `static` · ordinary intents | 188,039 | 158,453 | 24,020 | 20,007 | Fails gzip and Brotli |
| `utility` · on-demand intents | 188,561 | 158,959 | 24,080 | 20,066 | Fails gzip and Brotli |
| `compact-utility` · shorter IDs and on-demand intents | 187,023 | 157,421 | 24,021 | 20,014 | Fails gzip and Brotli |
| **`compact` · shorter IDs and ordinary intents** | **186,501** | **156,915** | **23,960** | **19,910** | **Pass** |

All four complete models expose the same 32 names. All include the 17 text utilities, two prototypes and nine native Card, field and Table modifiers. Only Alert strategy and the 236 shared fallback IDs vary. No budget or public token was removed. The selected model saves 39 gzip and 58 Brotli bytes over the product with the new definitions included. These figures rank only the tested candidates.

## Application comparison

Each row measures one production CSS asset. No JS, HTML or font sizes are included. All runs scan the same UI sources and a fixed set of common classes. The only additional candidates are none, `fluent-intent-warning` with `fluent-type-caption-1`, or all 32 names. The script asserts presence or absence for each literal selector, including similarly prefixed text roles. The all-names case scans the catalog. It does not render mutually exclusive variants on a single control.

| Model | Detected choices | Minified | Gzip | Brotli |
|---|---|---:|---:|---:|
| stock | None | 418,712 | 56,922 | 43,342 |
| scope | None | 412,486 | 56,697 | 43,224 |
| static | None | 408,644 | 56,358 | 43,088 |
| static | Two | 408,852 | 56,429 | 43,060 |
| static | All | 412,610 | 56,872 | 43,266 |
| utility | None | 408,310 | 56,325 | 43,026 |
| utility | Two | 408,698 | 56,448 | 43,098 |
| utility | All | 412,979 | 56,981 | 43,286 |
| compact-utility | None | 406,772 | 56,273 | 42,894 |
| compact-utility | Two | 407,160 | 56,395 | 42,980 |
| compact-utility | All | 411,441 | 56,931 | 43,285 |
| **compact** | **None** | **407,106** | **56,306** | **43,027** |
| **compact** | **Two** | **407,314** | **56,377** | **43,037** |
| **compact** | **All** | **411,072** | **56,822** | **43,175** |

In `compact`, the two-choice fixture adds one detected text rule. Warning already ships. In `compact-utility`, both require detection. With no choices, `compact-utility` saves another 33 gzip and 133 Brotli bytes. With two, `compact` saves 18 gzip bytes while `compact-utility` saves 57 Brotli bytes. With all choices, `compact` saves 109 gzip and 110 Brotli bytes. Small compressed differences can reverse across fixtures. The deployment decision also accounts for the two package limits and the extra Alert variables.

## Browser coverage

**Computed comparison passed.** Compare `stock` with `compact` and `utility` using their full compiled CSS. Each run compares 163 rows for light, dark, a nested token override and a disabled scope, then repeats under emulated forced colors. That gives 1,304 rows per candidate compared with the baseline. Each row samples 13 properties across typography, color, borders, shadow, dimensions and outline. The synthetic DOM covers text overrides, all intents with and without destructive fallback, Cards and their selection pseudo-element, field forwarding, validation, disabled controls and all six Table combinations. The two new utilities have separate positive and outside-scope controls. These comparisons use normalized browser values, without screenshot or assistive technology assertions.

**Live Playground passed.** The preferred model and the alternate intent implementation each passed all 64 tests with zero skips. They cover real React behavior, including providers, portals, interaction, field states, Table density, typography and forced colors. The test count is independent of the number of source files. The temporary migration changes test inputs and selectors to the new syntax. The original property expectations remain in place. The normal project test and type-check results below refer to the unchanged product.

## Earlier experiments under the attribute root

These controls explain the design decisions. Their baselines differ because each scans different app code. Do not compare their absolute app sizes with the table above.

```sh
node docs/audit-fluent/variants-check.mjs --browser
node docs/audit-fluent/engine-check.mjs --browser
node docs/audit-fluent/verify.mjs --browser
```

[variants-check](variants-check.mjs) tests two families in isolation. Direct utility paint fails on the unlayered Alert. Both native intent selectors and the three-variable approach preserve the measured values. In the staged experiment legacy info beats a warning class. Its 24,227 gzip and 20,166 Brotli distribution bytes include the old scope, staged Alert support, new text utilities and both pilots. It does not test a complete compatibility build.

[engine-check](engine-check.mjs) scans all installed sources plus copied Alert and Chart examples. Its baseline and unused pilot both measure 419,233 minified, 57,069 gzip and 43,418 Brotli bytes. Both classes used add 427 minified and 67 gzip bytes. Adding one unconditional boundary role costs nine gzip bytes even with neither class detected. The [interaction findings](engine-design.md#evidence-from-the-earlier-interaction-study) explain the slot collision and provider results.

### Small copied Button experiment

[verify.mjs](verify.mjs) verifies the 64 [pinned hashes](../../playground/src/demos/registry-install.json). It copies [Button](../../playground/src/components/ui/button.tsx), [Input](../../playground/src/components/ui/input.tsx) and an [upstream shadcn example](../../playground/src/demos/audit-upstream/button-rounded.tsx) unchanged into a temporary app. The example imports the same local Button as the custom composition. The app scans its TSX source, including the copied files. It uses the [Playground stylesheet](../../playground/src/index.css) with the gallery, external font and unrelated scan paths removed. Builds run in memory and the script removes its temporary project on exit.

### Consumer CSS

Each row is a separate Vite production build. Sizes cover one CSS asset in bytes. Gzip uses level 9 and Brotli uses quality 11. JS, HTML and fonts are excluded. Compare complete outputs because compression changes across builds.

| Scanned source | Minified | Gzip | Brotli | Δ gzip | New rules emitted |
|---|---:|---:|---:|---:|---|
| Existing theme | 221,853 | 30,089 | 23,910 | 0 | None |
| Both registered, neither used | 221,853 | 30,089 | 23,910 | 0 | None |
| Status only | 222,036 | 30,127 | 23,926 | +38 | `fluent-status-success` |
| Focus only | 222,097 | 30,143 | 23,905 | +54 | `fluent-focus` |
| Dynamic string concatenation | 221,853 | 30,089 | 23,910 | 0 | None |
| Focus class mentioned only in a TSX comment | 222,097 | 30,143 | 23,905 | +54 | `fluent-focus` |
| Both used | 222,280 | 30,176 | 23,978 | +87 | Both |

The script asserts the emitted utility names and checks exact CSS equality in the unused case. A reference in scanned text can count even if it is never rendered. The test scans just the temporary app's `src` directory. Repeat the check with the consuming project's paths. These figures apply to the two small definitions in this report and cannot predict a full catalog.

### Browser results

The script compares the first text Button in the copied block against the local text Button before and after the additions. It asserts height, left padding, weight and background color in each mode. The copied example deliberately uses `rounded-full`. Radius is outside this comparison.

| Mode | Both buttons, height / left padding / weight | Both backgrounds | Enhanced status surface | Link focus outline, before → after |
|---|---|---|---|---|
| Fluent light | 32 px / 12 px / 600 | `#0f6cbd` | `#f1faf1` | 1 → 2 px |
| Fluent dark | 32 px / 12 px / 600 | `#115ea3` | `#052505` | 1 → 2 px |
| Nested custom tokens | 32 px / 12 px / 600 | `#8712ad` | `#daffed` | 1 → 2 px |
| Fluent disabled | 32 px / 10 px / 500 | `oklch(0.205 0 0)` | Transparent | 1 → 1 px |

The unenhanced status background was transparent throughout. The custom mode sets two provider variables on `data-token-boundary`. The [project suite](../../playground/scripts/browser.test.ts#L664) separately exercises a real provider and an open dialog. This fixture uses static React output, keyboard Tab and computed CSS with transitions disabled. It does not exercise hydration or component event handlers.

### Existing issues observed again

These diagnostic cases change props **at the call site**. The component files remain identical. The observations describe the current result. The script prints them so a future fix can change them without breaking the benchmark.

| Case | Light-mode result | Interpretation |
|---|---|---|
| Large Button, changed slot, link using `buttonVariants` | 40/16 px height/padding on the original, 36/10 px on the other two | Some visual rules need the slot as well as classes. A trigger may intentionally own its geometry. |
| Input with focus, then a different slot | 12 px padding and 2 px underline become 10 px and a 1 px ring | Field styling and generic focus have different selectors. |
| Enabled Button with `data-disabled="false"` | Disabled surface `#f0f0f0` | Attribute presence and value checks disagree. |
| Custom `data-slot="label"` with `font-bold` | Weight 400 | A generic slot can attract a Nova override. |
| Independent `role="menuitem"` with `hover:bg-destructive` | Hover `#f5f5f5` | ARIA alone triggers a theme rule. |
| Direct `var(--color-primary)` in a nested skin | Outer Nova value in light, dark and brand modes | `bg-primary` follows the correct local color. Prefer semantic utilities and investigate direct aliases separately. |

### Original pilot distribution budget

The [repository test](../../theme/scripts/theme.test.mjs#L217) minifies the nine imported sheets before Tailwind selects utilities. For the pilot, the script models adding the status rule to `feedback.css` and the focus rule to `focus.css` in memory. An independent run in a disposable copy with the same two insertions produced identical sizes.

| Measure | Current | Pilot | Existing exclusive limit |
|---|---:|---:|---:|
| Source | 189,956 | 190,418 | 200,000 |
| Minified | 159,807 | 160,227 | 175,000 |
| Gzip | 23,999 | 24,091 | 24,000 |
| Brotli | 19,968 | 20,083 | 20,000 |

**Current checkout passes. The pilot fails only the distribution budget test** (21/22 theme tests passed in the temporary copy). The unused consumer pays zero additional CSS bytes while the distributed definitions still cost 92 gzip bytes. Keep tracking both figures. The [combined design](#distribution-comparison) fits the existing limits.


## Project checks on the unmodified baseline

| Check | Result |
|---|---|
| `pnpm test` | 22 theme, 9 registry and 39 Playground tests passed |
| `pnpm typecheck` | Both workspaces passed |
| `PLAYGROUND_BASE=/shadcn-ui-fluent/ pnpm build` | Both registry items validated, generated files checked, 68 reference pages built |
| `pnpm check:archive` | 15 files and the CSS export passed the offline installation check |
| `PLAYGROUND_BASE=/shadcn-ui-fluent/ pnpm --dir playground test:browser` | 64 Chromium tests passed |

Tests and types ran against the checkout. The build, archive and browser suite ran in a clean extraction of the same commit using installed dependencies, before the separate pilot. Run the full build to generate reference pages. The pre-existing ignored local registry artifacts still differ by one blank line in each embedded `surfaces.css`. [Distribution details](tokens.md) distinguish those files from the verified rebuild.

The 134 passing project tests do not imply one browser test per source file. The two experimental classes were checked separately. No fresh cross-browser, assistive technology or remote CI run is claimed.
