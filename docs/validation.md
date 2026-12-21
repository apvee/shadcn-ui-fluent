# Testing and validation

Use the [pull request checklist](../CONTRIBUTING.md#before-opening-a-pull-request) for the full command sequence. This guide explains what each comparison measures, where to find the evidence and which integration checks remain manual.

## Choose a check

Run commands from the workspace root with a full Git checkout and `tar` available. The comparison and migration tests extract historical sources from commits `3687075` and `14eb354`. A shallow clone may omit them.

| Change | Check | Evidence to inspect |
| --- | --- | --- |
| Registry generation or installation | `pnpm test:registry`, then `pnpm build:registry` | Repeated installs, component aliases, license targets and generated files |
| Slots, classes or public examples | `pnpm test:contract` | Changes to the [pinned contract](../scripts/fixtures/fluent-contract.json) and guide examples |
| Provider lifecycle or portals | `pnpm test:providers` | Focus, popup placement, token boundaries and cleanup |
| Layout, states or navigation | `pnpm --dir playground test:browser` | Production Playground and isolated layout fixtures |
| Catalog rendering | `pnpm test:parity` | Light and dark screenshot pairs and computed states. Includes provider checks. |
| Legacy installations | `pnpm test:fluent-upgrade` | Upgrade, preservation of local edits and rollback |
| Application compatibility or CSS cost | `pnpm test:fluent-consumer` | Isolated consumers, override comparisons and CSS measurements |

Run tests against the checked-in manifest before regenerating it. Build the production Playground before running its browser and parity suites. Use the same `PLAYGROUND_BASE` for the build and browser tests. CI uses `/shadcn-ui-fluent/`.

## Registry and migration

The [installation suite](../scripts/install.test.mjs) exercises the CLI with local GitHub responses. Check all three CSS entry layouts, custom component aliases and repeated installation with no formatter and with Prettier at 80 and 120 columns. A changed selector can create a second rule on reinstall even when the declarations are equivalent.

For a CLI or dependency update, also install in a clean application with real dependency resolution. Compare installing controls before and after the theme. Keep the starting CSS, aliases and version pins identical. Include a customized control and decline overwriting an edited provider. Check that the CLI reaches the CSS update after every prompt.

The [migration suite](../scripts/fluent-upgrade.test.mjs) compares an upgraded project with a clean installation carrying the same customizations. Unexpected edits to legacy styles or the project notice must stop cleanup before writes. Follow the [migration and rollback procedure](../README.md#migrating-from-pre-v1) for a real project.

## Browser validation

### Catalog comparisons

The [parity suite](../scripts/parity.test.mjs) samples all 68 pages in light and dark modes. It switches stylesheets on the same DOM and compares the installed theme with v0.9.0. Open `dist/validation/catalog/index.html` to see the largest differences first. Use the adjacent `catalog.json` for interaction states.

A pixel counts toward the reported difference when any RGB channel changes by more than 12 out of 255. The suite rejects a worst-case difference of 50% or more. A thin focus indicator can disappear while changing very few pixels. Review focus, text contrast, alignment and selection separately.

The [consumer comparison](../scripts/fixtures/nova-fluent/visual.mjs) uses seven fixed views. Each Fluent rendering must be closer to the historical rendering than plain Nova is. The [visual baseline](../scripts/fixtures/nova-fluent/baseline/visual-comparison.csv) supplies pixel counts and prototype measurements. The `Final theme` rows describe the historical prototype. The test retains the original view IDs in screenshots and JSON.

### Interaction and layout

Use the [Playground checklist](../playground/README.md#keyboard-and-narrow-screen-checks) to test narrow layouts, focus return and keyboard selection. Exercise hover, press, disabled, invalid and selected states in both directions. Check zoom, forced colors and reduced motion. Switch brands while a popup is open and verify that edited input survives.

For a targeted cross-browser run after building, install the matching Playwright binaries and run the layout fixtures from the Playground directory.

```sh
pnpm --dir playground exec playwright install chromium firefox webkit
cd playground
for engine in chromium firefox webkit; do
  LAYOUT_BROWSER=$engine node --test tests/layout/geometry.test.ts \
    tests/layout/composition.test.ts tests/layout/field-geometry.test.ts \
    tests/layout/surface-geometry.test.ts tests/layout/layout.test.ts \
    tests/layout/appearance-states.test.ts || exit 1
done
```

`LAYOUT_BROWSER` selects the engine for the [layout fixture](../playground/tests/fixtures/layout-fixture.ts). The full catalog suite uses Chromium. Check computed styles on the control itself, especially when an example uses a wrapper to handle overflow.

On macOS 27, Playwright Firefox 150.0.2 can hang before the first page opens. The [Playwright issue](https://github.com/microsoft/playwright/issues/42768) describes a conflict with the system Firefox data directory. For the local check, a separate copy of build 1522 used its own application data directory. Keep this workaround separate from the test assertions and the user’s browser profile.

The [override suite](../scripts/fixtures/nova-fluent/overrides.mjs) compares 23 customizations across Document and Section, light and dark modes, and widths of 390 and 980 pixels. Compare against Nova after class merging. Verify that overriding one edge or axis preserves defaults on the others.

## Provider and integration checks

- **Document.** Inspect the initial server HTML, then hydrate, switch brand and mode with a dialog open, press Escape and unmount. Confirm that the trigger regains focus and the previous document classes and direction return.
- **Section.** Run the [two-root example](embedded.md#run-the-repository-example). Inspect the actual portal destination and a Nova sibling. Dispose of the roots in both orders and test keyboard focus in the survivor.
- **Next.js.** A separate App Router check used Next.js 16.2.7 and React 19.2.3. Recheck streaming, hydration, static and dynamic navigation, and the initial trigger with JavaScript disabled in the target application. See the [SSR example](../README.md#server-rendering-with-nextjs-app-router).
- **React 18 and SPFx.** The SPFx 1.24.2 check built a production package and exercised two instances in a simulated SharePoint host with React 18.3.1. Verify JSX runtime resolution, theme conversion, portals and keyboard tracking on the actual tenant. Review [ref limitations](../README.md#react-1831-and-refs) before composing triggers. The React 18 check covers client rendering only.

## CSS size and performance

Open `dist/validation/nova-fluent/comparison.json` after the consumer suite. The [measurement script](../scripts/fixtures/nova-fluent/measure.mjs) builds Nova, v0.9.0 and Fluent with matching Tailwind sources. Compare minified, gzip and Brotli sizes for the same scan. Report provider JavaScript and registry JSON separately.

`delta` measures gzip bytes added to Nova. `sincePrototype` compares against the [historical CSS baseline](../scripts/fixtures/nova-fluent/baseline/css-size.csv). Keep its six `Final theme` rows in scan order. The empty scan still includes provider sources.

The review target is 3,000 additional gzip bytes per scan. Investigate larger increases and record the benefit and alternatives. The automated comparison requires the Fluent CSS to be larger than Nova and smaller than v0.9.0 in each scan.

### Release candidate measurements

| Scan | Nova gzip (bytes) | Fluent gzip (bytes) | Added bytes |
| --- | ---: | ---: | ---: |
| No controls | 2,408 | 11,562 | 9,154 |
| Button | 4,207 | 13,342 | 9,135 |
| Six controls | 6,586 | 15,847 | 9,261 |
| Profile | 8,782 | 18,266 | 9,484 |
| Deadlines | 8,979 | 18,408 | 9,429 |
| All 64 controls | 30,826 | 41,546 | 10,720 |

Every scan exceeds the review target. Scoped slot rules and accessibility styles contribute a fixed cost even with few controls. Earlier experiments removed forced-color indicators or broke field focus and responsive overrides. Preserve those behaviors when evaluating a smaller build. The full catalog saves 11,233 gzip bytes compared with v0.9.0 at 52,779 bytes.

## Release candidate verification

The local verification on 20 December 2026 covered the unreleased `1.0.0-rc.1` candidate. The [changelog](../CHANGELOG.md) tracks release status. Match the artifact before applying these results to another build.

- **Artifact** — `dist/registry/fluent.json`
- **SHA-256** — `1769027ebc25a9e4b7f2412fffa31acae534ddcba4411f453a4c3b7cbae45eb6`
- **Toolchain** — Node 22.20.0, pnpm 10.33.4, shadcn 4.24.1, Tailwind CSS 4.3.5 and Vite 8.4.2
- **Runtime** — React 19.2.3, Base UI 1.9.0, Fluent UI React 9.75.3 and Playwright 1.60.0 with Chromium 148
- **Result** — 320 tests passed across the main suites (98), Chromium and layout tests (203), parity and providers (9), migration (6) and isolated consumers (4).

The [appearance checks](../playground/tests/layout/appearance-states.test.ts) cover bottom strokes on hover for underlined Combobox and Select fields and for Native Select. They also check dark hover backgrounds on Select and Native Select.

## Known limitations

- **Calendar Single.** With `react-day-picker` 10.0.1, Arrow Right can move the visual marker while DOM focus stays on the selected day. Enter can deselect the old day and leave focus on the body. Check the [day button ref](../playground/src/components/ui/calendar.tsx#L181), actual focus and selection independently.
- **Toast.** F6 followed by two Tabs and Escape returned focus to the trigger. Moving focus directly to Close before Escape left focus on the body. Repeat both paths after a Base UI upgrade.
- **RTL and overlays.** Some Nova compositions retain physical corners or icon offsets. Inspect narrow popups and nested directions. Coordinate independent modals at the [host level](embedded.md#coordinate-with-the-host).
- **Accessibility.** Automated state checks sample particular controls, themes and backgrounds. Follow the [screen reader checks](../playground/README.md#screen-reader-checks) and review contrast on the actual application surfaces.
