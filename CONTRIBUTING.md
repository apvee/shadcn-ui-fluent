# Contributing

Use Node 22.20.0 and pnpm 10.33.4 as pinned in the root [package.json](package.json). Run the following commands from the workspace root. The lockfile pins shadcn 4.24.1, Tailwind CSS 4.3.5, Base UI 1.9.0, Lightning CSS 1.33.0 and Playwright 1.60.0. Use the React 19.2.3 reference environment and test the [React 18.3.1 subset](README.md#react-1831-and-refs) separately.

```sh
corepack enable
pnpm install --frozen-lockfile
pnpm dev
```

## Where to make changes

Start with the [theme generation architecture](README.md#theme-generation-architecture). Edit only the root `README.md`. The prepack hook checks generated CSS, copies that guide into the package and rebuilds the ESM files and declarations from an empty output directory. The generated package guide is ignored by Git. A package README change affects the tarball digest even if every CSS file stays identical.

- **Theme** — Keep reusable styles in [theme/css](theme/css/). Scope Fluent rules to `.fluent`. Prefer existing shadcn slots and state attributes. Check [the class reference](README.md#class-reference) before adding a new public option.
- **Tokens** — Edit the typed sources in [theme/scripts](theme/scripts/). Use the native references and typography from `@fluentui/react-theme` 9.2.3. Microsoft’s provider supplies the values. Preserve the numeric defaults in the eight z-index references. Run `pnpm build:theme` to regenerate `fluent.generated.css` and compile the ESM providers and declarations.
- **Providers** — Edit [theme/src](theme/src/). Use the stable exports from `@fluentui/react-components` 9.75.3. Keep the two entry points independent. Keep mode resolution deterministic across server and browser. Preserve the client directives and extensionless helper imports in registry source. [The ESM build](theme/scripts/esm-imports.mjs) adds explicit extensions in the package.
- **Registry** — [The generator](scripts/generate.mjs) reads the flat list of unique relative imports in [tailwind.css](theme/css/tailwind.css) for file discovery. Both items use `registry:file` targets. Keep the ten stylesheets and three license files under `~/styles/shadcn-ui-fluent/`. Target `@components/fluent/` for both TSX providers, `theme-mode.ts` and `radius-tokens.ts` so they follow the app’s `aliases.components` setting. The items request Base UI and Fluent dependencies by name so existing versions can be reused. Both generators read the same `themeAliases` from [tailwind.ts](theme/scripts/tailwind.ts). Use dashless registry keys and typed Fluent token names. The CSS generator adds the leading dashes. The registry tests independently compare the shipped CSS with both items. Run `pnpm build:registry` after changing those imports, aliases or installation paths. Keep both registry items working and commit the regenerated `registry.json`.
- **Playground** — Put examples and demo-only styles in [playground](playground/). The workspace dependency loads the local theme directly. Edit [providerThemes.ts](playground/src/providerThemes.ts) for accents. Preserve all 64 shadcn modules, imported examples and their SHA-256 checks.
- **Embedded CSS** — Keep the [scoped example](docs/embedded.md) based on the same compiled CSS. Check both the provider and its separate popup root against host styles before and after disposal.

Commit the generated files alongside their sources. Keep build output, package archives and local environment files out of Git. When updating upstream components, record the pinned revision and verify the installed files against the [component hashes](playground/src/demos/registry-install.json). Preserve third-party notices.

### Trace a change through the generator

| Change | Edit here | Verify here |
|---|---|---|
| Native provider references or upstream token updates | [Typed references](theme/scripts/tailwind.ts) | Inspect `pnpm --dir theme report` and check both modes with a nested provider |
| Mode inference, document ownership, local portals or IDs | [Provider sources](theme/src/) | Run the [provider](theme/scripts/providers.test.mjs) and [mode](theme/scripts/theme-mode.test.mjs) checks, the documented Next.js dialog and the embedded browser fixture |
| Which token supplies a semantic color, radius, shadow or Tailwind utility | [Mappings](theme/scripts/tailwind.ts) | Run `pnpm build:registry` and compare the emitted CSS and both registry items |
| Numeric spacing and sibling margins | [Directional generator](theme/scripts/spacing.ts) | Run [compiled measurements](scripts/spacing-browser.test.mjs), including asymmetric pixel tokens, Streamdown and the fallback. Run the independent section fixture after scope changes |
| Scope boundaries, CSS order within the generated file or typography emission | [CSS generator](theme/scripts/generate-theme.ts) | Check [theme tests](theme/scripts/theme.test.mjs), then `pnpm test:parity` against a production build |
| Styles for an existing Nova part or a fixed modifier | The owning stylesheet in [theme/css](theme/css/) | Test the unchanged stock markup and the unthemed case. Verify that modifier selectors survive an empty scan |
| A reusable visual treatment for copied controls | The relevant `@utility` block in [actions](theme/css/actions.css), [surfaces](theme/css/surfaces.css), [feedback](theme/css/feedback.css), [fields](theme/css/fields.css) or [focus](theme/css/focus.css) | Update the [example metadata](playground/src/reference/fluent-utilities.ts) and [independent consumer expectations](scripts/consumer-utilities.mjs). Test empty, isolated, combined and responsive scans |
| File discovery, installation paths or a registry item | [Entry imports](theme/css/tailwind.css) and [registry generator](scripts/generate.mjs) | Run `pnpm check:registry` after rebuilding, then exercise both installs, upgrades and rollback |

For a new control, first check whether it already uses a Base Nova part. Preserve the part and its existing selectors. Use the [custom classes](README.md#custom-and-copied-components) on additional elements. Add a new utility only if the existing combinations cannot express its properties and interaction states. Keep the 17 text roles derived from the upstream typography export.

## Required cleanup for every change

Before finishing each task, review the files you touched. Remove obsolete code, unused imports, redundant overrides, stale comments and temporary debugging changes. Update affected tests and documentation. Check public exports, generated references and downstream consumers before removing anything that appears unused.

Keep experiments in a dedicated temporary directory. Remove the files and stop the processes you created for the experiment, including after a failed check. Preserve existing workspace changes and services the user asked to keep running.

Compare `git status --short --untracked-files=all` before and after the task. Review staged and unstaged diffs and run `git diff --check` and `git diff --cached --check`. Account for every changed file, including regenerated sources. Resolve any accidental changes from the task before considering it complete.

## CSS size budgets

Run `pnpm --dir theme test` with the pinned Node version. The budget test concatenates the imported sheets in cascade order without the import statements, including all 34 optional utility definitions. It minifies with Lightning CSS 1.33.0 and compresses the minified result. Compare bytes before and after the change. The following limits are exclusive.

| CSS measurement | Local V1 candidate | Limit |
|---|---:|---:|
| UTF-8 source | 131,775 | 135,000 |
| Minified | 109,438 | 110,000 |
| gzip level 9 | 16,328 | 17,000 |
| Brotli quality 11 | 14,055 | 15,000 |

Review the complete CSS graph before updating its digest. The [token browser checks](scripts/token-browser.test.mjs) cover all 53 runtime aliases, 6,006 contrast pairs, default fonts, legacy shadows and motion. The contrast pairs measure potential combinations across seven profiles. Evaluate accessibility on the actual foreground and surface as well.

Keep meaningful private names. Reuse an existing recipe when its properties and interaction states match. Omit quotes around attribute values only when the value is a valid CSS identifier. The contract audit parses data-slot attributes in both spellings. When grouping cursor rules, preserve specificity and test disabled and read-only controls alongside explicit cursor utilities. A scan with no optional classes must emit the same CSS as a build stripped of those definitions. Evaluate application cost separately.

### Consumer measurements

The following historical benchmark preceded the mixed-direction CSS changes. This local Vite comparison used an account settings form with the same Button, Input, Checkbox, Switch, Dialog, Popover and lazy Textarea. Compare both light and dark operation in the same production build. Use identical scanned files, Tailwind settings and minification. Sum the entry and static JavaScript imports plus CSS, compressing each file separately. Exclude HTML, fonts and lazy chunks. These illustrative measurements are in bytes.

| Application | JS gzip | CSS gzip | Initial gzip | Initial Brotli |
|---|---:|---:|---:|---:|
| Previous CSS, no Fluent runtime | 115,411 | 30,565 | 145,976 | 124,142 |
| Previous CSS, existing Microsoft provider | 130,502 | 30,565 | 161,067 | 135,282 |
| V1 provider benchmark, direct `/document` import | 131,044 | 23,056 | 154,100 | 130,019 |

The initial gzip cost rose by 8,124 bytes for the first app and fell by 6,967 bytes for the second. Record bundle modules and hashes alongside sizes. Check that the document build excludes the Section implementation. Measure startup, theme changes and open-popup updates separately from compressed size. Report the browser version, warm-up, sample count and observed distribution. A byte count alone cannot predict latency.

The installed consumer matrix includes a larger scan of all stock components. Measured maxima were 364,729 minified bytes, 50,952 gzip and 38,155 Brotli. Its exclusive limits are 375,000, 53,000 and 40,000 bytes respectively. The minified build is 10,271 bytes below its limit. Run `pnpm test:parity` after building to compare 1,304 reviewed rows and run `pnpm test:providers`, including the shared-page fixture.

## Before opening a pull request

```sh
pnpm --dir theme report
pnpm test
pnpm typecheck
PLAYGROUND_BASE=/shadcn-ui-fluent/ pnpm build
pnpm --dir playground exec playwright install chromium
pnpm check:registry
pnpm check:archive
PLAYGROUND_BASE=/shadcn-ui-fluent/ pnpm --dir playground test:browser
pnpm test:parity
pnpm test:fluent-upgrade
pnpm test:fluent-consumer
pnpm --dir playground check:unused
git diff --check
git diff --cached --check
```

Run the tests before the build so stale generated files are visible. Use the same base path when building and previewing. CI compiles the providers once during the theme tests and reuses them for type checks and the Playground build. Standalone Playground commands handle their own prerequisites. The archive check needs a built registry and Chromium. It packs the theme once, performs a local HTTP registry install and installs the archive offline in separate npm and pnpm apps. Each app resolves its own peers and renders a stock Popover in Chromium. The check changes the theme while the popup is open, verifies the edited input and unmounts the section. Verify all 25 archive entries, CSS and ESM exports, type declarations, peer identity, server markup, licenses and README bytes. The tarball, Git revision and SHA-256 manifest for the tarball and all three registry outputs are in `dist/validation/release/`. Verify a clean build with `(cd dist && shasum -a 256 -c validation/release/SHA256SUMS)` and compare the recorded revision with `git rev-parse HEAD`. The upgrade and installed consumer suites reuse that archive after checking its revision and digest. They pack a fresh copy if the revision or package inputs differ. A dirty package build records the revision with a `-dirty` suffix and cannot be reused. A checksum mismatch fails verification. Review the diff after the build. CI repeats these checks on pushes and pull requests and fails if rebuilding changes tracked files.

For dependency changes, commit the updated lockfile and run `pnpm audit`. Review the affected dependency paths and verify the affected examples after an update.

For provider changes, verify initial server markup, hydration continuity and route changes in a production Next.js App Router consumer. Test mixed directions, keyboard return, live theme updates and cleanup while a modal is open. Run the [embedded fixture](docs/embedded.md#run-the-repository-example) in Chromium, Firefox and WebKit. Include independent bundles, unique prefixes, light sections under dark ancestors and both orders of disposal. Document any missing coverage, including real host checks. A simulated web part cannot certify SharePoint compatibility.

For visual changes, follow the [Playground checks](playground/README.md#things-to-try). Compare Nova and Fluent in both light and dark modes. Include keyboard focus, disabled and invalid states where applicable. For token changes, verify that changing the provider accent also updates an open dialog.

When changing installation behavior or upgrading the CLI, run `pnpm test:registry` with the pinned shadcn CLI. The tests use a local GitHub fixture. After building, run `pnpm test:fluent-upgrade` to exercise fresh and repeated installs and upgrades from v0.9.0.

In a separate Base Nova app, [try the local registry](README.md#try-the-registry-locally) with `@/components` and a custom components alias. Follow the [upgrade walkthrough](README.md#upgrade-or-reinstall-a-registry-item) with `add --dry-run` and `add --diff` before and after reinstalling. Compare the preview with the actual changes in both destinations, the stylesheet and dependencies. Test skipped edits and deliberate replacement with `--overwrite`. Check the [migration of old provider files](README.md#move-existing-registry-providers), one double-quoted import and all 53 mappings after formatting and manual cleanup. Build the app and test rollback.

Describe the change, list the checks you ran and include screenshots for visible changes. Update the [shared README](README.md) when changing public behavior.

## Regression evidence

Use a full Git checkout for the install tests. The historical fixture is read from Git only to test replacement and rollback in an isolated app. No compatibility selectors ship in v1. Exercise both registry items across the three stylesheet layouts and the packed package exports. Verify both the generated output and the rendered result.

The fixtures under [scripts/fixtures](scripts/fixtures/) preserve the audited Base Nova and API contracts from `b3b291d` alongside reviewed layout and native token changes. They are independent of normal generation. To change one, compare an isolated build of the reference revision with the candidate using the same browser and Node versions. Inspect each changed slot, token or style in light, dark, provider and unthemed scopes with and without forced colors. Include the reason and the before/after evidence in the review. Do not refresh snapshots automatically.

Inspect `dist/validation/changes.json` for unexpected differences and `dist/consumer/assets.json` for scanned selectors, asset hashes and compressed sizes. Test new behavior separately from the preserved contracts. Use the same literal names in the guide, Playground reference, consumer fixture and shipped CSS.

## Layout review

Base Nova and the application choose sizes, spacing steps, layout and variants. Map named radii to provider tokens. Map the [ten numeric spacing steps](README.md#spacing-and-motion) to both Fluent axes. Preserve structural utilities, arbitrary lengths, unmatched steps and the Tailwind unit. Keep the 20 Fluent inputs in pixels so only numeric spacing scales with the root font. A change from `h-7` to `h-[28px]` at a 16 px root must preserve button padding and type. Never infer a control variant from a height class. Test equivalent utilities and the combined result of `cn()` with [geometry probes](playground/scripts/geometry.test.ts).

Keep geometric exceptions narrow and test the failure they address. Examples include translating physical offsets in RTL, containing a checkbox target, keeping a popup within available space and letting long actions wrap. Table density is an explicit opt-in. Prefer the components layer for defaults and keep optional utilities under `fluent-*`. Use `&:where(.fluent) :where(...)` so a variant such as `md:fluent` cannot apply part of the theme to an unscoped control. Test the order of the stock size, logical default and responsive replacement against the pinned compiler. Avoid substring checks on class names to infer whether a block controls layout. Check stock controls inside their real parents and exercise explicit base, directional and responsive utilities.

Keep Fluent control fixes in the distributed stylesheets. Reproduce each fix in a consumer fixture without the catalog styles, then check the Playground in both skins. Preserve the stock Nova baseline. Local CSS handles catalog layout and the Nova document’s dark color scheme. The [ownership tests](playground/scripts/theme.test.mjs) check local CSS selectors and flag Tailwind variants that depend on the catalog wrapper. For custom markup, use `not-in-[.fluent]:` when an ordinary Tailwind utility would override the Fluent treatment. Check copied examples outside the wrapper, including body portals, keyboard focus and reduced motion.

Test explicit horizontal and vertical spacing aliases with different custom values. Padding, margin and gap read local `--nova-x-*` and `--nova-y-*` values without a selector variant. The generator’s `@theme reference` fallbacks use Tailwind’s `--spacing` outside Fluent and in browsers without typed arithmetic. Check pseudo-element margins as well as the stock Marker separator. Keep explicit Tailwind shorthands such as `--spacing-wide: 10px 20px` intact in both skins. Only sibling spacing needs `@scope`. Verify direct children and reversal in both bundle orders of the embedded fixture.

Use the public functional utility API to reset physical edges on RTL add-ons and options. Preserve logical defaults in the components layer. Recheck responsive overrides in the compiled CSS after compiler upgrades. Verify that directional and responsive utilities still win on stock controls. Use the same [radius profile](theme/src/radius-tokens.ts) in both providers and the Playground.

The browser suite includes [layout probes](playground/scripts/layout.test.ts) and [composition tests](playground/scripts/composition.test.ts) with compiled Tailwind classes, merged class names and pointer checks. For additional engines with their Playwright binaries installed, run `(cd playground && PLAYGROUND_BASE=/shadcn-ui-fluent/ LAYOUT_BROWSER=firefox node --test scripts/layout.test.ts scripts/composition.test.ts scripts/*geometry.test.ts)` and repeat with `webkit`. Check the live examples in the [Playground](playground/README.md#things-to-try). Compare bounds as well as scroll sizes and test RTL with root sizes of 16, 20, 24 and 32 px.

The geometry cleanup removed 16 slot-to-sheet associations across actions, feedback, fields and surfaces. The calendar scroller and wrapping questionnaire actions bring the reviewed total to 209. These associations in the contract are independent of the pinned source hashes and 1,304 computed-style rows. The [core digest](scripts/consumer-core.json) now covers the approved CSS graph with all 34 optional utilities removed. Review individual selector changes before accepting a new digest. Both control builds must match the empty scan byte for byte.

## Theme overrides

Prefer the existing Nova class, then a shadcn semantic variable or a scoped Tailwind variable. For a Fluent-specific role, use the exact reference from `@fluentui/react-theme` in the owning stylesheet, for example `var(--colorBrandBackgroundHover)`. Never assign values to Fluent’s native tokens in the distributed theme. Keep component state local and preserve Nova defaults outside Fluent scopes.

Keep palette entries in Tailwind’s order. Put the weighted white or black first in each `color-mix()`, followed by the family’s 500 anchor.

Run `pnpm build:theme` and `pnpm --dir theme test`. Check native reads against the SDK references, including fallback values, and reject writes to provider tokens. Verify [local brand overrides](README.md#tokens-and-tailwind) with and without a boundary, inside a nested provider and in an open popup.
