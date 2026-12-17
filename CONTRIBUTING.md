# Contributing

Use the Node version in `engines.node` and the pnpm version in `packageManager` in the root [package.json](package.json). Run these commands from the workspace root.

```sh
corepack enable
pnpm install --frozen-lockfile
pnpm dev
```

## Where to make changes

Start with the [theme generation architecture](README.md#theme-generation-architecture). The published reference and the root guide must match byte for byte. Edit `README.md`, copy it to `theme/README.md` and check both with `pnpm test:contract`. A package README change affects the tarball digest even if every CSS file stays identical.

- **Theme** — Keep reusable styles in [theme/css](theme/css/). Scope Fluent rules to `.fluent`. Prefer existing shadcn slots and state attributes. Check [the class reference](README.md#class-reference) before adding a new public option.
- **Tokens** — Edit the typed sources in [theme/scripts](theme/scripts/). Use the pinned Fluent exports for provider references and light and dark fallbacks. Run `pnpm build:theme` to regenerate `fluent.generated.css`.
- **Registry** — [The generator](scripts/generate.mjs) follows imports from [tailwind.css](theme/css/tailwind.css) for file discovery. Both generators read the same `themeAliases` from [tailwind.ts](theme/scripts/tailwind.ts). Use dashless registry keys and typed Fluent token names. The CSS generator adds the leading dashes. The registry tests independently compare the shipped CSS with both items. Run `pnpm build:registry` after changing those imports, aliases or installation paths. Keep both registry items working and commit the regenerated `registry.json`.
- **Playground** — Put examples and demo-only styles in [playground](playground/). The workspace dependency loads the local theme directly. Edit [the gallery generator](playground/scripts/generate-gallery-accents.ts) for accent presets and run `pnpm --dir playground gallery:accents`. Keep the installed shadcn components unchanged.

Commit the generated files alongside their sources. Keep build output, package archives and local environment files out of Git. When updating upstream components, record the pinned revision and verify the installed files against the [component hashes](playground/src/demos/registry-install.json). Preserve third-party notices.

### Trace a change through the generator

| Change | Edit here | Verify here |
|---|---|---|
| Provider input, fallback sharing or an accent that must vary independently | [Token manifest](theme/scripts/fluent-tokens.ts) | Inspect `pnpm --dir theme report` and check both modes with a nested provider |
| Which token supplies a semantic color, radius, shadow or private role | [Mappings](theme/scripts/tailwind.ts) | Run `pnpm build:registry` and compare the emitted CSS and both registry items |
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

Run `pnpm --dir theme test` to see the byte counts. The test concatenates the stylesheets imported by `theme/css/tailwind.css` in order and minifies them with the pinned Lightning CSS version. Keep the UTF-8 source below 200,000 bytes and the minified CSS below 175,000 bytes. The minified output must stay below 24,500 bytes with gzip level 9 and 20,400 bytes with Brotli quality 11. Use the pinned Node version for reproducible compression results.

The complete v1 catalog measures 180,986 source bytes, 153,078 minified, 22,787 gzip and 18,856 Brotli on Node 22.20.0. Keep meaningful private names. Reuse an existing recipe when its properties and interaction states match. Measure both the distributed CSS and the compiled consumer cost. In particular, a scan with no optional classes must emit the same CSS as a build stripped of those definitions.

## Before opening a pull request

```sh
pnpm test
pnpm typecheck
PLAYGROUND_BASE=/shadcn-ui-fluent/ pnpm build
pnpm check:archive
pnpm --dir playground exec playwright install chromium
PLAYGROUND_BASE=/shadcn-ui-fluent/ pnpm --dir playground test:browser
pnpm test:parity
pnpm test:fluent-upgrade
pnpm test:fluent-consumer
git diff --check
```

Run the tests before the build so stale generated files are visible. Use the same base path when building and previewing. The archive check needs a built registry. It packs the theme once, installs that file offline in separate npm and pnpm apps and verifies the files and public CSS export in both. The tarball, Git revision and SHA-256 manifest for the tarball and all three registry outputs are in `dist/validation/release/`. Verify a clean build with `(cd dist && shasum -a 256 -c validation/release/SHA256SUMS)` and compare the recorded revision with `git rev-parse HEAD`. Review the diff after the build. CI repeats these checks on pushes and pull requests and fails if rebuilding changes tracked files.

For dependency changes, commit the updated lockfile and run `pnpm audit`. Review the affected dependency paths and verify the affected examples after an update.

For visual changes, follow the [Playground checks](playground/README.md#things-to-try). Compare Nova and Fluent in both light and dark modes. Include keyboard focus, disabled and invalid states where applicable. For token changes, verify that changing the provider accent also updates an open dialog.

If you change installation behavior, [try the registry locally](README.md#try-the-registry-locally) in a separate Base Nova app. The automated installation tests use the real shadcn CLI with a local GitHub fixture. They do not contact a published repository. Before reinstalling the same version, run `pnpm check:upgrade --app /absolute/path/to/app` to check the managed files, global import and inline mappings. Review the [repair instructions](README.md) before using `--fix-import`. This option only normalizes plain theme imports. Resolve conflicts in the mapping blocks yourself.

Describe the change, list the checks you ran and include screenshots for visible changes. Update both the [main README](README.md) and [package README](theme/README.md) when changing public behavior.

## Regression evidence

Use a full Git checkout for the install tests. The historical fixture is read from Git only to test replacement and rollback in an isolated app. No compatibility selectors ship in v1. The installer exercises three registry layouts and the packed CSS export. Verify both the generated output and the rendered result.

The fixtures under [scripts/fixtures](scripts/fixtures/) pin the reviewed Base Nova, API and computed-style contracts from `b3b291d`. They are independent of normal generation. To change one, compare an isolated build of the reference revision with the candidate using the same browser and Node versions. Inspect each changed slot, token or style in light, dark, provider and unthemed scopes with and without forced colors. Include the reason and the before/after evidence in the review. Do not refresh snapshots automatically.

Inspect `dist/validation/changes.json` for unexpected differences and `dist/consumer/assets.json` for scanned selectors, asset hashes and compressed sizes. Test new behavior separately from the preserved contracts. Use the same literal names in the guide, Playground reference, consumer fixture and shipped CSS.

## Layout review

The application controls external sizes, responsive behavior and alignment across controls. Use the components layer for defaults where possible. Retain scoped exceptions for internal geometry, focus, clipping and collision prevention. Keep optional Tailwind utilities under `fluent-*`. The shared `@utility fluent` registration is reserved for stock sizing. Use `&:where(.fluent) :where(...)` so a variant such as `md:fluent` cannot apply part of the theme to an unscoped control. Test the order of the stock size, logical default and responsive replacement against the pinned compiler. Avoid substring checks on class names to infer whether a block controls layout. Check stock controls inside their real parents and exercise explicit base, directional and responsive utilities.

The browser suite includes [layout probes](playground/scripts/layout.test.ts) and [composition tests](playground/scripts/composition.test.ts) with compiled Tailwind classes, merged class names and pointer checks. For additional engines with their Playwright binaries installed, run `LAYOUT_BROWSER=firefox node --test playground/scripts/layout.test.ts playground/scripts/composition.test.ts` and repeat with `webkit`. Check the live examples in the [Playground](playground/README.md#things-to-try). Compare bounds as well as scroll sizes and test RTL with root sizes of 16, 20 and 32 px.

The layout review against `7ee0929` retired 14 slot-to-sheet associations for field composition, button groups and footer dimensions, header gaps, markers and alert actions. It added the inset Menubar label for RTL. The stabilization review added two AlertAction associations for the grid and button wrapping. The 202 reviewed associations in the contract are independent of the pinned source hashes and 1,304 computed-style rows. The [core digest](scripts/consumer-core.json) now covers the approved CSS graph with all 34 optional utilities removed. Review individual selector changes before accepting a new digest. Both control builds must match the empty scan byte for byte.

## Theme overrides

Prefer the existing Nova class, then a shadcn semantic variable or a scoped Tailwind variable. If no equivalent preserves the role across custom providers, add a typed entry to `overrideTokens` in [tailwind.ts](theme/scripts/tailwind.ts). Use its `--nova-<role>` property in the override. Keep component state local. The generator is responsible for provider references and fallbacks.

Run `pnpm build:theme` and `pnpm --dir theme test`. The checks cover direct provider references, local name collisions, missing private variables and unused roles. Any necessary direct reference needs a reproducible case, an explanation beside the declaration and a test restricted to the specific file, selector, property and token.
