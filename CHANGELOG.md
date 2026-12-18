# Changelog

## 1.0.0 (unreleased)

### Breaking changes

- Fluent styling now requires Microsoft’s FluentProvider and a complete v9 theme. Older CSS-only setups need a provider. The generated light and dark web palettes and the `--fluent-*` token aliases have been removed. Follow the [migration guide](README.md#migrating-from-pre-v1) for native replacements.
- Replace v0.9.0’s `data-skin="fluent"` with the `fluent` class. Document and Section set it automatically. Remove the copied `PortalBoundary` helper. Choose one document owner for server rendering and body portals or client-rendered sections for independent widgets. Existing providers can [reuse their theme and context](README.md#reuse-an-existing-fluentprovider).
- Move Alert `data-intent`, Card, field and Table `data-appearance`, and caller-set Table `data-size` to [component classes](README.md#migrating-from-pre-v1). Keep Nova’s own size and variant props and state attributes. If you tried the preview’s `data-typography`, switch to `fluent-type-*` classes. The old styling attributes have no compatibility layer.
- Both registry items now install the providers, `theme-mode.ts` and `radius-tokens.ts` under `@components/fluent/`, resolved through `aliases.components`. The ten stylesheets and three license files stay in `styles/shadcn-ui-fluent/`. [Preview the upgrade with shadcn](README.md#upgrade-or-reinstall-a-registry-item) and [migrate earlier provider imports](README.md#move-existing-registry-providers).
- Document and Section preserve the original [radius scale](README.md#themes-and-mode) by setting Large, XLarge and 2XLarge to 6, 8 and 12 px respectively, even in custom themes. This also affects native Fluent UI controls in scope. For a [direct FluentProvider](README.md#reuse-an-existing-fluentprovider), spread `SHADCN_FLUENT_RADIUS_TOKENS` last to match.
- Custom spacing themes now need [pixel lengths on both Fluent axes](README.md#spacing-and-motion). Numeric padding, margin, gap and sibling spacing at the ten mapped steps follow these tokens automatically. Rebuild isolated section assets with the matching [scope script](docs/embedded.md).
- The registry requests Fluent and Base UI dependencies. The ESM package adds named exports, types and dedicated `/document` and `/section` entry points alongside `/tailwind.css`.

### Features and retained behavior

- Both providers infer light or dark mode from the theme background and accept explicit overrides. They synchronize Fluent and Base UI direction. Section supports an optional Fluent ID prefix and dedicated Base UI popup destination.
- Component styles now read Fluent tokens directly, including `--strokeWidthThin` for thin focus rings. When overriding brand colors locally, use [`data-token-boundary` or a nested `FluentProvider`](README.md#tokens-and-tailwind) to keep a Button’s resting color in sync with hover and pressed colors.
- The 53 managed aliases now resolve in CSS at Fluent boundaries, including nested providers and dedicated portals. Default text and monospace fonts follow the active provider.
- Simplified Field and Card state rules and restored Tailwind’s palette order. The 286 shades use Fluent anchors at 500. Absolute white and black retain their Tailwind defaults.
- Legacy `shadow` follows shadow4 and `shadow-inner` reads the neutral shadow key. Filter and text shadows preserve their geometry, including the two layers of `drop-shadow`.
- Enter and exit follow Fluent’s fast duration. Accordion and Collapsible follow normal duration. Explicit duration utilities take precedence.
- Keep unmodified Base Nova components, semantic colors, [15 modifiers, 17 typography roles and 17 custom utilities](README.md#class-reference). Tailwind generates the optional utilities used by the app. Nova remains available outside Fluent scope.
- Base Nova keeps its [control and icon sizes](README.md#layout-and-responsive-classes). Tailwind keeps structural sizing, unmapped steps and arbitrary lengths. In browsers with typed arithmetic, mapped spacing scales with the root font. CSS `@scope` isolates sibling margins and reversal.
- Mapped margins on `::before` and `::after` follow the local Fluent spacing scale. Padding, margin and gap preserve both values of a Tailwind token such as `--spacing-wide: 10px 20px` in Nova and Fluent.
- Constrained cards can scroll to every calendar date. Questionnaire reset actions wrap to prevent overlap on narrow screens.
- The Playground uses available width to switch between the permanent catalog and a sheet. The header wraps and wide examples scroll locally.
- Tables use Base Nova row sizing by default. Both [compact density classes](README.md#component-modifiers) support responsive overrides. Checkbox targets stay inside their cells.
- [Corner radii](README.md#corner-radii) now map `rounded-4xl` to `borderRadius5XLarge`. Badge uses this mapping. Card, Dialog and AlertDialog use `rounded-xl`.
- Stock fields use Fluent label, hint and validation typography.
- Choose [registry installation](README.md#install-with-the-shadcn-cli) or the [local package archive](README.md#manual-installation-from-the-archive). Review aliases and mount the chosen provider in the application entry.
- Native controls follow the color scheme of each Fluent scope and portal. The theme contains accessible Trace suffixes, centers standalone Pagination arrows and applies the choice font to Questionnaire shortcuts.
- Toast now supports `fluent-toast-inverted` and `fluent-toast-fade`. Use the fade for a single notification. Selectable Cards use the theme’s action and disabled cursors.
- The theme supplies action cursors for enabled controls and portalled content, including Dialog and Sheet close buttons. The Playground no longer overrides Nova cursors.
- The Playground now renders Nova’s original indeterminate Progress. Copied error messages, links, transcript controls and table options use the surrounding Fluent scope and work outside the catalog.
- Fluent layout, alignment and directional icons follow nested explicit writing directions. The embedded CSS example preserves qualified section selectors and rejects ambiguous animation names.
- The package no longer pins the consumer to the workspace Node version. Packing verifies generated CSS, rebuilds providers and includes the root guide. Offline npm and pnpm checks exercise the same archive with separate runtime dependencies.

### Support limits

- React 19 is the full catalog reference. React 18.3.1 has [client-side ref and composition limits](README.md#react-1831-and-refs). MessageScroller and Questionnaire require React 19. React 17 is unsupported.
- SPFx 1.24.x is a simulated target. Verify the host supplies a supported React version. Shared pages require [coordinated CSS and one Keyborg instance](docs/embedded.md), separate root and Fluent prefixes, and application checks for literal and third-party IDs. Coordinate one open modal across independent roots. Overlapping dialogs can both be hidden from assistive technology. Verify host behavior and overlay ownership in the target environment.
