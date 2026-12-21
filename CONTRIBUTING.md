# Contributing

Use Node 22.20.0 and pnpm 10.33.4 as pinned in [package.json](package.json). Run commands from the workspace root. Use a full Git checkout with `tar` available. The comparison fixtures read v0.9.0 from `3687075` and the migration fixtures read the old registry from `14eb354`.

```sh
corepack enable
pnpm install --frozen-lockfile
pnpm dev
```

## Where to make changes

Use the [architecture guide](docs/architecture.md) to choose where a change belongs and the [validation guide](docs/validation.md) to interpret test results. Follow the [theme source guide](theme/README.md) to trace a rule from its token or slot to the installed CSS.

| Change | Source | Check |
|---|---|---|
| Semantic colors, type and motion | [Token mappings](theme/scripts/theme/tailwind.ts) | [Browser probes](scripts/token-browser.test.mjs) for nested providers, local brands and Nova outside the scope |
| Component defaults and state rules | [CSS assembly](theme/scripts/theme/nova.ts), [actions](theme/scripts/theme/actions.ts), [controls](theme/scripts/theme/controls.ts), [surfaces](theme/scripts/theme/surfaces.ts) and [appearances](theme/scripts/theme/appearances.ts) | [Consumer tests](scripts/nova-fluent.test.mjs) and [Playground comparisons](playground/README.md#things-to-try) |
| Document lifecycle, Section portals, mode or radius overrides | [Provider sources](theme/src/) | `pnpm --dir theme test`, `pnpm test:providers` and the [embedded fixture](docs/embedded.md#run-the-repository-example) |
| Registry files, dependencies or selector formatting | [Generator](scripts/generate.mjs) | `pnpm build:registry`, `pnpm test:registry` and `pnpm test:fluent-upgrade` |
| Catalog layout, examples or accent presets | [Playground](playground/README.md) | `pnpm --dir playground test` and the production browser suite |

The private [provider workspace](theme/package.json) compiles local ESM and declarations for the Playground. `pnpm build:theme` builds providers only. Consumers receive the four sources through `fluent`. Preserve the client directives, extensionless helper imports, components alias targets and license notices.

`pnpm build:registry` regenerates [registry.json](registry.json), validates it with shadcn 4.24.1 and checks `dist/registry/` against the sources. Commit the regenerated manifest with the changes. Restart development after regeneration. The [installer](scripts/consumer-install.mjs) applies the local item in a temporary project and writes the Playground CSS cache.

## Theme changes

1. Reproduce the issue with stock Nova and the installed theme. Keep original component files and `cn()` unchanged. Prefer existing semantic tokens, then scoped defaults in `@layer components`. Use a targeted utility only when the default still wins after class merging.
2. Keep rules inside `.fluent`. Read native Microsoft variables at the provider boundary. Preserve consumer aliases, Nova siblings, explicit classes, responsive variants and focus indicators. Check the actual merged class names and computed styles in both modes and directions.
3. Exercise keyboard focus and return, disabled and invalid states, open overlays, reduced motion and forced colors where applicable. Check narrow layouts, zoom and edited inputs during a brand change. Follow the [Playground accessibility checks](playground/README.md#screen-reader-checks).
4. When updating shadcn, reconcile the official Base Nova index with the [pinned revision](registry/upstream.json) and [installed file hashes](playground/src/demos/registry-install.json). Review changed slots and default classes with the [contract tests](scripts/fluent-baseline.test.mjs) before changing expectations. Follow the [example refresh procedure](playground/README.md#refresh-official-demos).

## Before opening a pull request

Run tests before rebuilding to expose stale generated files. Use the same base path for build and browser tests.

```sh
pnpm test
pnpm typecheck
PLAYGROUND_BASE=/shadcn-ui-fluent/ pnpm build
pnpm --dir playground exec playwright install chromium
PLAYGROUND_BASE=/shadcn-ui-fluent/ pnpm --dir playground test:browser
pnpm test:parity
pnpm test:fluent-upgrade
pnpm test:fluent-consumer
pnpm check:registry
git diff --check
git diff --cached --check
git status --short --untracked-files=all
```

[CI](.github/workflows/ci.yml) reuses the provider build from the tests, checks for generated drift and saves `dist/registry/` and `dist/validation/` for seven days. The Pages job targets only the Playground on pushes to `main`.

- **Registry.** `pnpm test` includes the local GitHub fixture, three CSS layouts and repeated installs with and without formatting. The [upgrade suite](scripts/fluent-upgrade.test.mjs) rehearses [manual migration and rollback](README.md#migrating-from-pre-v1) for both old items. These fixtures use declared dependencies. Verify actual package installation separately in a clean app when changing dependencies or the CLI. Check the diff, lockfile, both install orders and a locally edited component.
- **Visual review.** `pnpm test:parity` requires the production Playground. Inspect paired images in `dist/validation/catalog/index.html` and state measurements in `catalog.json`. The [comparison](scripts/parity.test.mjs) samples each page in both modes and flags large changes. Review small differences in contrast, spacing and focus manually.
- **Providers.** Parity also runs `pnpm test:providers`. The Chromium fixture checks two client roots. Separately test [React 18.3.1](README.md#react-1831-and-refs) using `SECTION_REACT_ROOT` and verify actual host integration. For SSR changes, test hydration and navigation in the target application.
- **Consumers.** `pnpm test:fluent-consumer` exercises SSR, hydration, overlays and explicit overrides. Review `dist/validation/nova-fluent/comparison.json`. Compare minified, gzip and Brotli CSS for identical scans against Nova. Investigate deltas above 3,000 gzip bytes per scenario and document the benefit and lighter alternatives. Measure provider JavaScript and registry JSON separately.

For dependency updates, review `pnpm audit` and include the lockfile. Remove temporary experiments and stop servers you started. Review staged and unstaged changes, preserving unrelated work. Describe the change, list checks and remaining gaps, and include screenshots for visible changes.
