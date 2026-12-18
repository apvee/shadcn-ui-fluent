# Changelog

## 1.0.0 (unreleased)

### Breaking changes

- Fluent styling now requires Microsoft’s FluentProvider and a complete v9 theme. Older CSS-only setups need a provider. The generated light and dark web palettes and the `--fluent-*` token aliases have been removed. Follow the [migration guide](README.md#migrating-from-pre-v1) for native replacements.
- Choose one document owner for server rendering and body portals. Use client-rendered sections for independent widgets. Remove the earlier portal helper. Existing providers can [reuse their theme and context](README.md#reuse-an-existing-fluentprovider).
- Both registry items now install the providers and `theme-mode.ts` under `@components/fluent/`, resolved through `aliases.components`. The ten stylesheets and three license files stay in `styles/shadcn-ui-fluent/`. [Migrate earlier provider imports](README.md#move-existing-registry-providers) and use `pnpm check:upgrade --app /absolute/path/to/app` to verify all 16 files together.
- The registry requests Fluent and Base UI dependencies. The ESM package adds named exports, types and dedicated `/document` and `/section` entry points alongside `/tailwind.css`.

### Features and retained behavior

- Both providers infer light or dark mode from the theme background and accept explicit overrides. They synchronize Fluent and Base UI direction. Section supports an optional Fluent ID prefix and dedicated Base UI popup destination.
- Keep unmodified Base Nova components, semantic colors, [13 modifiers, 17 typography roles and 17 custom utilities](README.md#class-reference). Tailwind generates the optional utilities used by the app. Nova remains available outside Fluent scope.
- Form columns, button widths, responsive overlays and sidebar sizing stay under [application control](README.md#layout-and-responsive-classes).
- Choose [registry installation](README.md#install-with-the-shadcn-cli) or the [local package archive](README.md#manual-installation-from-the-archive). Review aliases and mount the chosen provider in the application entry.

### Support limits

- React 19 is the full catalog reference. React 18.3.1 has [client-side ref and composition limits](README.md#react-1831-and-refs). MessageScroller and Questionnaire require React 19. React 17 is unsupported.
- SPFx 1.24.x is a simulated target. Verify the host supplies a supported React version. Shared pages require [coordinated CSS and one Keyborg instance](docs/embedded.md), separate root and Fluent prefixes, and application checks for literal and third-party IDs. Verify host behavior and overlay ownership in the target environment.
