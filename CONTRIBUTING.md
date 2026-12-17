# Contributing

Use the Node version in `engines.node` and the pnpm version in `packageManager` in the root [package.json](package.json). Run these commands from the workspace root.

```sh
corepack enable
pnpm install --frozen-lockfile
pnpm dev
```

## Where to make changes

- **Theme** — Keep reusable styles in [theme/css](theme/css/). Scope Fluent rules to `.fluent`. Prefer existing shadcn slots and state attributes. Check [the class reference](README.md#class-reference) before adding a new public option.
- **Tokens** — Edit the typed sources in [theme/scripts](theme/scripts/). Use the pinned Fluent exports for provider references and light and dark fallbacks. Run `pnpm build:theme` to regenerate `fluent.generated.css`.
- **Registry** — [The generator](scripts/generate.mjs) follows imports from [tailwind.css](theme/css/tailwind.css) for file discovery. Both generators read the same `themeAliases` from [tailwind.ts](theme/scripts/tailwind.ts). Use dashless registry keys and typed Fluent token names. The CSS generator adds the leading dashes. The registry tests independently compare the shipped CSS with both items. Run `pnpm build:registry` after changing those imports, aliases or installation paths. Keep both registry items working and commit the regenerated `registry.json`.
- **Playground** — Put examples and demo-only styles in [playground](playground/). The workspace dependency loads the local theme directly. Edit [the gallery generator](playground/scripts/generate-gallery-accents.ts) for accent presets and run `pnpm --dir playground gallery:accents`. Keep the installed shadcn components unchanged.

Commit the generated files alongside their sources. Keep build output, package archives and local environment files out of Git. When updating upstream components, record the pinned revision and verify the installed files against the [component hashes](playground/src/demos/registry-install.json). Preserve third-party notices.

## Required cleanup for every change

Before finishing each task, review the files you touched. Remove obsolete code, unused imports, redundant overrides, stale comments and temporary debugging changes. Update affected tests and documentation. Check public exports, generated references and downstream consumers before removing anything that appears unused.

Keep experiments in a dedicated temporary directory. Remove the files and stop the processes you created for the experiment, including after a failed check. Preserve existing workspace changes and services the user asked to keep running.

Compare `git status --short --untracked-files=all` before and after the task. Review staged and unstaged diffs and run `git diff --check` and `git diff --cached --check`. Account for every changed file, including regenerated sources. Resolve any accidental changes from the task before considering it complete.

## CSS size budgets

Run `pnpm --dir theme test` to see the byte counts. The test concatenates the stylesheets imported by `theme/css/tailwind.css` in order and minifies them with the pinned Lightning CSS version. Keep the UTF-8 source below 200,000 bytes and the minified CSS below 175,000 bytes. The minified output must stay below 24,500 bytes with gzip level 9 and 20,400 bytes with Brotli quality 11. Use the pinned Node version for reproducible compression results.

The complete v1 catalog measures 191,471 source bytes, 160,916 minified, 24,439 gzip and 20,327 Brotli on Node 22.20.0. Keep meaningful private names. Reuse an existing recipe when its properties and interaction states match. Measure both the distributed CSS and the compiled consumer cost. In particular, a scan with no optional classes must emit the same CSS as a build stripped of those definitions.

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

## Theme overrides

Prefer the existing Nova class, then a shadcn semantic variable or a scoped Tailwind variable. If no equivalent preserves the role across custom providers, add a typed entry to `overrideTokens` in [tailwind.ts](theme/scripts/tailwind.ts). Use its `--nova-<role>` property in the override. Keep component state local. The generator is responsible for provider references and fallbacks.

Run `pnpm build:theme` and `pnpm --dir theme test`. The checks cover direct provider references, local name collisions, missing private variables and unused roles. Any necessary direct reference needs a reproducible case, an explanation beside the declaration and a test restricted to the specific file, selector, property and token.
