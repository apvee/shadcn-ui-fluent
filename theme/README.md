# Nova Fluent theme architecture

This private workspace contains the CSS rules and React providers for the single `fluent` shadcn registry item. For installation, provider examples and the public API, start with the [application guide](../README.md). For a live comparison with the same Base Nova components, use the [Playground](../playground/README.md).

## From source to application

1. [nova.ts](scripts/theme/nova.ts) assembles the scoped CSS object. The rules reference Microsoft Fluent UI variables so one installation supports different brands and modes.
2. [generate.mjs](../scripts/generate.mjs) writes [registry.json](../registry.json). It includes the CSS, dependencies on `@fluentui/react-components` and `@base-ui/react`, four provider source files and three license notices. The generator stabilizes selector text across Prettier print widths because the shadcn CLI matches selectors by their text on reinstall.
3. `pnpm build:registry` runs the generator, validates the manifest and builds the local item in `dist/registry/fluent.json` with the source contents embedded. Only the manifest is tracked.
4. In the application, `shadcn add` merges the rules into the configured Tailwind stylesheet, resolves `@components/fluent/` through the application's alias and places the notices in `styles/shadcn-ui-fluent/` under the project root. The application compiles its CSS and imports the installed providers directly.

The [private package](package.json) serves local tests and the Playground. `pnpm build:theme` compiles the providers and declarations into `theme/dist/` and [fixes local ESM imports](scripts/esm-imports.mjs). Registry generation reads the TypeScript sources directly.

## Where a style comes from

See [Choosing where to style a component](../docs/architecture.md#choosing-where-to-style-a-component) for the order of precedence and a worked example.

| Source | Responsibility |
|---|---|
| [tailwind.ts](scripts/theme/tailwind.ts) | Maps Nova semantic roles, type, strokes and motion to Fluent tokens. |
| [nova.ts](scripts/theme/nova.ts) | Binds variables at theme boundaries and combines layer rules, including fields, dialogs, calendar and sidebar. |
| [fields.ts](scripts/theme/fields.ts) | Defines field borders, focus, validation and disabled states. |
| [layout.ts](scripts/theme/layout.ts) | Maps Nova spacing and physical insets to direction-aware defaults. |
| [actions.ts](scripts/theme/actions.ts) | Sets cursors and interactive states for buttons, toggles, menus, navigation and other actions. |
| [controls.ts](scripts/theme/controls.ts) | Styles controls including sliders, scrollbars, switches, progress and spinners. Handles animation, reduced motion and forced colors. |
| [surfaces.ts](scripts/theme/surfaces.ts) | Defines card, table and alert surfaces and card selection states. |
| [appearances.ts](scripts/theme/appearances.ts) | Defines opt-in utilities, typography, field appearances and notification styles. |

Trace a color from the component to the provider. For a primary Button, Nova's `bg-primary` resolves to `var(--primary)` through its inline Tailwind alias. The theme binds `--primary` to `var(--colorBrandBackground)`. The generated Microsoft theme class supplies the actual value. Check the computed value on the control and on any open popup after changing the brand.

The bindings apply at `.fluent`, nested `.fui-FluentProvider` elements and descendants marked with `data-token-boundary`. A boundary recomputes aliases where native variables change. A portal outside that subtree needs its own matching scope and variables.

Component defaults live in `@layer components`. Rules that depend on stock slots, classes or state attributes also use targeted corrections in `@layer utilities`. Sonner uses unlayered CSS, so the theme sets its properties on individual notifications. Tailwind generates the [opt-in utilities](../README.md#fluent-classes) from complete class names in scanned files. Check explicit consumer overrides in each mode when changing a selector.

## Runtime ownership

Both wrappers take a complete Fluent UI `Theme`, spread the [6, 8 and 12 px radius overrides](src/radius-tokens.ts) last and share direction with Base UI. They disable Microsoft's automatic portal styling and manage scope explicitly. The `.fluent` class activates the theme and `.dark` activates dark variants independently.

| Owner | Scope and lifecycle |
|---|---|
| [FluentDocumentProvider](src/FluentDocumentProvider.tsx) | One owner per document. The wrapper renders the scope during SSR. On the client it mirrors the theme class, `.fluent`, mode and direction onto `html` for body portals. Cleanup removes the classes it added and restores the previous direction and dark state. |
| [FluentSectionProvider](src/FluentSectionProvider.tsx) | A client-side region. After mounting, it creates a scoped Base UI portal under the owning document's body and renders ordinary children back into the local host. Nested Base UI popups inherit the portal scope. The document root stays unchanged. |

[theme-mode.ts](src/theme-mode.ts) uses explicit `mode` when supplied. Otherwise it infers dark mode from an opaque hexadecimal `colorNeutralBackground1` with relative luminance below 0.18. Other formats default to light. Pass `mode` explicitly for dynamic colors.

For multiple roots, set a distinct Fluent `idPrefix` and React `identifierPrefix` per root. See the [embedded guide](../docs/embedded.md) for CSS isolation, portal destinations and cleanup. An iframe or shadow root also needs the stylesheet inside its own tree.

## Verify a change

Run commands from the repository root with the [pinned toolchain](../CONTRIBUTING.md).

- After changing the theme or installed sources, run `pnpm build:registry` and review the manifest diff. Use `pnpm check:registry` to check an existing build without rewriting it.
- Run `pnpm typecheck` and `pnpm test` for provider types, installation, catalog and public API checks.
- Run `pnpm build:playground` before `pnpm test:parity`. Use `pnpm test:fluent-consumer` for installed applications and `pnpm test:fluent-upgrade` for migration and reinstall checks. Follow the [review checklist](../CONTRIBUTING.md#before-opening-a-pull-request) for the full browser suite.
