# Contributing

Use the Node version in `engines.node` and the pnpm version in `packageManager` in the root [package.json](package.json). Run these commands from the workspace root.

```sh
corepack enable
pnpm install --frozen-lockfile
pnpm dev
```

## Where to make changes

- **Theme** — Keep reusable styles in [theme/css](theme/css/). Scope Fluent rules to `data-skin="fluent"`. Prefer existing shadcn slots and state attributes. Check [the attribute reference](README.md#theme-attribute-reference) before adding a new public option.
- **Tokens** — Edit the typed sources in [theme/scripts](theme/scripts/). Use the pinned Fluent exports for provider references and light and dark fallbacks. Run `pnpm build:theme` to regenerate `fluent.generated.css`.
- **Registry** — [The generator](scripts/generate.mjs) follows the imports from [tailwind.css](theme/css/tailwind.css) and collects the inline aliases. Run `pnpm build:registry` after changing those imports, aliases or installation paths. Keep both registry items working and commit the regenerated `registry.json`.
- **Playground** — Put examples and demo-only styles in [playground](playground/). The workspace dependency loads the local theme directly. Edit [the gallery generator](playground/scripts/generate-gallery-accents.ts) for accent presets and run `pnpm --dir playground gallery:accents`. Keep the installed shadcn components unchanged.

Commit the generated files alongside their sources. Keep build output, package archives and local environment files out of Git. When updating upstream components, record the pinned revision and verify the installed files against the [component hashes](playground/src/demos/registry-install.json). Preserve third-party notices.

## Before opening a pull request

```sh
pnpm test
pnpm typecheck
pnpm build
```

Run the tests before the build so stale generated files are visible. Review the diff after the build. CI repeats these checks on pushes and pull requests and fails if rebuilding changes tracked files.

For dependency changes, commit the updated lockfile and run `pnpm audit`. Review the affected dependency paths and verify the affected examples after an update.

For visual changes, follow the [Playground checks](playground/README.md#come-verificare-gli-esempi). Compare Nova and Fluent in both light and dark modes. Include keyboard focus, disabled and invalid states where applicable. For token changes, verify that changing the provider accent also updates an open dialog.

If you change installation behavior, [try the registry locally](README.md#try-the-registry-locally) in a separate Base Nova app. The automated installation tests use the real shadcn CLI with a local GitHub fixture. They do not contact a published repository.

Describe the change, list the checks you ran and include screenshots for visible changes. Update both the [main README](README.md) and [package README](theme/README.md) when changing public behavior.
