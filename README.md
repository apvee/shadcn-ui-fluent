# Fluent Design for shadcn/ui

[Install](#install-into-an-existing-base-nova-app) · [Architecture](#theme-architecture) · [Providers](#wrap-the-app-in-fluentprovider) · [Next.js](#server-rendering-with-nextjs-app-router) · [Embedded widgets](docs/embedded.md) · [Migration](#migrating-from-pre-v1) · [Playground](playground/README.md)

**Nova Fluent** applies a Microsoft Fluent UI v9 theme to the Base Nova components you install with shadcn. Keep the original TSX, props, `cn()` and `className` overrides. Your app chooses the theme and controls when it changes.

## Install into an existing Base Nova app

### Requirements

- Start with a working TypeScript project using React and React DOM together. The catalog reference uses React 19.2.3, Base UI 1.9.0, Fluent UI React 9.75.3 and Tailwind CSS 4.3.5. See [React 18.3.1 and refs](#react-1831-and-refs) for the client-only subset.
- In `components.json`, keep `"style": "base-nova"`, `"tsx": true`, `tailwind.cssVariables: true`, an empty Tailwind prefix and working path aliases. Point `tailwind.css` to the Tailwind 4 entry your app loads.
- Keep the Nova imports, `@theme inline` color and radius aliases, `dark` variant, `:root` and `.dark` values. Tailwind must scan your UI, installed providers and application code. See the [Playground CSS template](playground/src/index.css). A custom alias such as a fixed `--color-primary` can bypass the provider.

Save your work before installing. If you have `theme` or `theme-src-app`, [migrate first](#migrating-from-pre-v1).

### Try the registry locally

For this unreleased checkout, use Node 22.20.0 and pnpm 10.33.4 in the repository root.

```sh
pnpm install --frozen-lockfile
pnpm build:registry
```

From the app directory containing `components.json`, replace the path with the absolute path to the built file.

```sh
pnpm dlx shadcn@4.24.1 add /absolute/path/to/checkout/dist/registry/fluent.json
```

### Install with the shadcn CLI

Once the desired revision is available on GitHub, you can use the repository shorthand instead. The following command reads the default branch. For repeatable installs, append `#REF` to `fluent`, replacing `REF` with the full commit SHA.

```sh
pnpm dlx shadcn@4.24.1 add apvee/shadcn-ui-fluent/fluent
```

The same `registry:theme` item works with `src/index.css`, `app/globals.css` and `src/app/globals.css`.

| Destination | What to check in the diff |
|---|---|
| `tailwind.css` from `components.json` | shadcn merges the item's `css` rules into this file. Keep the app's semantic aliases. No extra stylesheet import or Tailwind plugin is needed. |
| `fluent/` under `aliases.components` | Keep `FluentDocumentProvider.tsx`, `FluentSectionProvider.tsx`, `theme-mode.ts` and `radius-tokens.ts` together. With `@/components` and `@/*` mapped to `./src/*`, these land in `src/components/fluent/`. |
| `styles/shadcn-ui-fluent/` at the app root | Keep `LICENSE`, `LICENSE.fluentui.txt` and `LICENSE.shadcn.md`. |
| Manifest and lockfile | The item requests `@fluentui/react-components` and `@base-ui/react` by name. Check resolved versions even on reinstall. The CLI can reuse an incompatible version. |

Use one copy of React, React DOM, Base UI and Fluent UI per application so components share context. The `theme/` workspace is private. Consumers compile the four sources in their app.

Add controls normally, before or after the theme, for example `pnpm dlx shadcn@4.24.1 add button input dialog`. The item leaves your controls, entry point and theme manager alone. [Mount a provider](#wrap-the-app-in-fluentprovider) to activate Fluent.

### Upgrade or reinstall a registry item

Back up the app, including untracked files and the lockfile. Preview the same revision you plan to install. Adjust the paths to match your app.

```sh
item=/absolute/path/to/checkout/dist/registry/fluent.json
pnpm dlx shadcn@4.24.1 add "$item" --dry-run
pnpm dlx shadcn@4.24.1 add "$item" --diff src/index.css
pnpm dlx shadcn@4.24.1 add "$item" --diff src/components/fluent/FluentSectionProvider.tsx
```

1. Review every conflicting file. Run `pnpm dlx shadcn@4.24.1 add "$item"` interactively. Answer **no** for local edits and merge them by hand. Use `--overwrite` only to replace all conflicting files deliberately. Even with `-y`, a modified provider can prompt. Closing stdin can produce exit code 0 before CSS is applied.
2. Check the actual diff for skipped files, missing rules, duplicates and obsolete selectors. The CLI matches selector text. Preserve generated `/**/` comments that stabilize formatting. [Install tests](scripts/install.test.mjs) repeat the same item three times in each layout, unformatted and with Prettier 3.9.9 at 80 and 120 columns. Recheck with your formatter and compare changed revisions with a clean install.
3. Build your app. Verify light and dark modes, keyboard focus, a live theme change in an open popup and any local overrides. Use the [rollback procedure](#rollback) if needed.

## Wrap the app in FluentProvider

Choose one document owner for a page, including server-rendered content and overlays mounted on the body. Both supplied providers wrap Microsoft's `FluentProvider`. Adjust the imports below to your components alias.

```tsx
// src/main.tsx
import { createRoot } from "react-dom/client"
import { webLightTheme } from "@fluentui/react-components"
import { FluentDocumentProvider } from "@/components/fluent/FluentDocumentProvider"
import App from "./App"
import "./index.css"

createRoot(document.getElementById("root")!).render(
  <FluentDocumentProvider theme={webLightTheme}>
    <App />
  </FluentDocumentProvider>
)
```

Document synchronizes the generated theme class, `fluent`, `dark` and `dir` on `html` for body portals and restores the previous state on unmount. Give it exclusive ownership of those settings. Keep user preferences in your app.

### Themes and mode

Pass a complete Microsoft `theme`, for example `theme={isDark ? webDarkTheme : webLightTheme}`. Replace the object to change a brand while keeping children mounted. Supply matching hover, pressed and focus colors. Check contrast in each mode.

- Both providers infer mode from `colorNeutralBackground1`. Opaque hex values with relative luminance below 0.18 resolve to dark. For dynamic or translucent colors, pass `mode="light"` or `mode="dark"` explicitly. Mode alone leaves the palette unchanged.
- `dir` defaults to the inherited Fluent direction and synchronizes Base UI. Use `dir="rtl"` or `dir="ltr"` where direction changes. Check physical properties such as the outer corners of a horizontal ButtonGroup in RTL.
- The providers merge [shared radius tokens](theme/src/radius-tokens.ts) last. Large, XLarge and 2XLarge become 6, 8 and 12 px, including on native Fluent controls in scope. Extra `className` values apply to the provider element.

### Independent sections and popups

Use Section for a client-rendered region. It leaves `html` alone and mounts its children in the browser. Base UI 1.9.0 routes nested popups to a dedicated destination under the body with the section's theme, mode and direction.

```tsx
import { teamsDarkTheme } from "@fluentui/react-components"
import { FluentSectionProvider } from "@/components/fluent/FluentSectionProvider"
import { ProjectDialog } from "./ProjectDialog"

export function Projects() {
  return (
    <FluentSectionProvider theme={teamsDarkTheme} dir="ltr" idPrefix="sales-">
      <ProjectDialog />
    </FluentSectionProvider>
  )
}
```

Keep independent Nova content outside every Fluent scope. A dark ancestor can still activate Tailwind `dark:` variants in a light section. For shared pages, follow the [embedded CSS guide](docs/embedded.md) to scope Preflight, utilities, dark variants and portal styles. That example needs CSS `@scope` with scope limits.

### Reuse an existing FluentProvider

Spread `SHADCN_FLUENT_RADIUS_TOKENS` from `@/components/fluent/radius-tokens` last into the theme. Apply `className={isDark ? "fluent dark" : "fluent"}` to the provider. Keep Fluent and Base UI direction in sync.

For portals outside the root, share the generated theme class, `fluent`, mode and direction with the actual destination. See [Document](theme/src/FluentDocumentProvider.tsx) for lifecycle and cleanup. For an independent region with stock Base UI portals, use [Section](#independent-sections-and-popups). A nested Microsoft provider alone changes inline colors while an overlay can still inherit the outer theme.

### Server rendering with Next.js App Router

Keep the layout on the server and import the Microsoft theme in a client boundary. Match the first server and client theme, mode and direction. The provider subtree receives its theme during server rendering. The document root receives the generated class after mounting.

```tsx
// src/Providers.tsx
"use client"

import type { ReactNode } from "react"
import { webDarkTheme } from "@fluentui/react-components"
import { FluentDocumentProvider } from "@/components/fluent/FluentDocumentProvider"

export function Providers({ children }: { children: ReactNode }) {
  return (
    <FluentDocumentProvider theme={webDarkTheme} dir="ltr">
      {children}
    </FluentDocumentProvider>
  )
}
```

```tsx
// src/app/layout.tsx
import type { ReactNode } from "react"
import { Providers } from "../Providers"
import "./globals.css"

export default function Layout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" dir="ltr" className="dark">
      <body><Providers>{children}</Providers></body>
    </html>
  )
}
```

```tsx
// src/ProjectDialog.tsx
"use client"

import {
  Dialog, DialogContent, DialogDescription, DialogTitle, DialogTrigger,
} from "@/components/ui/dialog"

export function ProjectDialog() {
  return (
    <Dialog>
      <DialogTrigger>Open project</DialogTrigger>
      <DialogContent>
        <DialogTitle>Project</DialogTitle>
        <DialogDescription>Review project details.</DialogDescription>
      </DialogContent>
    </Dialog>
  )
}
```

Render `<ProjectDialog />` on the page. The [server test](playground/tests/unit/portal-ssr.test.mjs) checks this trigger in the initial HTML. After hydration, open the dialog and press Escape to verify focus returns. Test streaming styles and navigation in your own app.

### Multiple roots and SharePoint Framework

Use one CSS-safe prefix per widget for React's `identifierPrefix` and Section's `idPrefix`. Generate unique literal and third-party IDs separately. Share Keyborg across bundles and coordinate one open modal at a time. Wait for removal and focus restoration before opening another. Follow the [mount and cleanup example](docs/embedded.md#mount-each-widget).

For SPFx 1.24.2 with React 18.3.1, set `compilerOptions.jsx` to `"react-jsx"` in the solution's `tsconfig.json`. Classic JSX produced TS2686 in the generated providers and the stock Nova Button. Make sure `react/jsx-runtime` resolves to the same React version as the host, especially with linked dependencies. React 17 is unsupported. Check [Microsoft's SPFx compatibility table](https://learn.microsoft.com/en-us/sharepoint/dev/spfx/compatibility) for your version.

The local check built a production `.sppkg` and ran two instances of its web part in Chromium with a simulated SharePoint host and a separately loaded [scoped stylesheet](docs/embedded.md). Verify theme conversion, keyboard tracking and overlay behavior in your actual tenant before deployment.

### React 18.3.1 and refs

The [embedded fixture](docs/embedded.md#run-the-repository-example) exercised two client roots, nested sections, live theme changes, a direct Popover trigger and both disposal orders with React 18.3.1.

Use React 19 for the full catalog, including MessageScroller and Questionnaire (`@shadcn/react` 0.3.1 expects React 19 for these integrations). React 18 SSR is unverified. Only use React 18.3.1 for client cases where every ref reaches the native element. A successful type check or a visible popup can hide a missing ref.

- In React 18, refs on the stock Button and Input function components can fail. For a programmatic focus target, put the ref on the DOM element, for example `<button ref={saveRef} className={buttonVariants()}>Save</button>`.
- Style a Popover, DropdownMenu or Tooltip trigger directly with `buttonVariants()`. Use a real link for HoverCard navigation. Avoid `render={<Button />}` and nested wrappers that drop refs. Check placement and focus return.
- For Dialog or Sheet, disable the stock close button with `showCloseButton={false}` and render a named close primitive such as `<DialogClose>Close</DialogClose>`. Use a native Base UI close primitive for AlertDialog cancellation if the composed button drops its ref.
- For Combobox, the default composition can duplicate input and trigger IDs. In React 18 the visible field can stay empty after selection. Render a native input and separate trigger. With `import { Combobox as Base } from "@base-ui/react/combobox"`, add `Base.Clear` if needed.

```tsx
<PopoverTrigger className={buttonVariants({ variant: "outline" })}>
  Open
</PopoverTrigger>
```

Set `disabled` on the Combobox root so it reaches both the native field and the separate trigger. This is the project picker in the Playground.

```tsx
import { Combobox as Base } from "@base-ui/react/combobox";
import {
  Combobox, ComboboxContent, ComboboxInput, ComboboxItem, ComboboxList, ComboboxTrigger,
} from "@/components/ui/combobox";

export function ProjectCombobox({ disabled = false }: { disabled?: boolean }) {
  return (
    <Combobox items={["Orders", "Sales"]} disabled={disabled}>
      <ComboboxInput
        aria-label="Find a project"
        placeholder="Find a project"
        showTrigger={false}
        render={<input data-slot="input-group-control" className="h-8 min-w-0 flex-1 bg-transparent px-2.5 py-1 text-base outline-none md:text-sm" />}
      >
        <ComboboxTrigger aria-label="Open projects" />
        <Base.Clear aria-label="Clear project">×</Base.Clear>
      </ComboboxInput>
      <ComboboxContent>
        <ComboboxList>
          {item => <ComboboxItem key={item} value={item}>{item}</ComboboxItem>}
        </ComboboxList>
      </ComboboxContent>
    </Combobox>
  );
}
```

For multiple selection, get `const anchor = useComboboxAnchor()`, use `<ComboboxChips render={<div ref={anchor} />}>` and pass `anchor={anchor}` to ComboboxContent. For explicit removal, set `showRemove={false}` on the chip and put a labelled `Base.ChipRemove` inside. Verify selection, clearing, reopen, disabled input, anchoring and every ARIA relationship in your own composition. Keep the upstream files unchanged.

## Theme architecture

The `fluent` registry item connects three parts of your application.

1. **Installation.** The shadcn CLI merges the theme rules into the CSS file configured in `components.json` and copies the two providers and their two helpers under your components alias. Your Base Nova controls and `cn()` stay in place.
2. **Compilation.** Tailwind builds utilities from the classes in your source files. Keep Nova’s `@theme inline` aliases and dark variant. Scoped rules use the controls’ existing slots and state attributes for hover, press, selection and focus.
3. **Runtime.** Microsoft’s `FluentProvider` exposes the active theme as CSS variables. The [Document](#wrap-the-app-in-fluentprovider) or [Section](#independent-sections-and-popups) wrapper places `.fluent`, the provider’s theme class and the appropriate mode on the controls and their portal destination. Changing the brand or mode updates the rendered controls without a CSS rebuild.

See the [theme source guide](theme/README.md) for the generator, CSS layers and provider lifecycle. The [Playground](playground/README.md#how-the-playground-applies-the-theme) shows how to switch skins while preserving component state.

## Tokens and Tailwind

For example, a Nova Button uses `bg-primary`. Its inline alias `--color-primary: var(--primary)` makes Tailwind emit `background-color: var(--primary)`. Inside `.fluent`, `--primary` reads the provider’s `--colorBrandBackground`. The focus ring follows `--colorCompoundBrandStroke` through `--ring`. External CSS can use the same [semantic variables](theme/scripts/theme/tailwind.ts).

A nested Microsoft provider recomputes these values. If you override native variables on a descendant, add `data-token-boundary` there and update the portal owner separately.

Keep `className` literals in scanned files. For example, `<Card className="border shadow-none ring-0">` replaces the shadow and ring with a border. Test responsive and state variants in both modes. A stock dark variant can still win over a light-only override. See the [field examples](playground/src/demos/FieldAppearances.tsx) for explicit colors in both modes.

The React 19 install comparison found the same 64 UI files as plain Nova in both installation orders. Keep the same starting CSS when comparing files. Without a `--font-heading` alias the CLI omitted `font-heading` on seven titles in both versions. Form has no UI file. The [Playground](playground/README.md) includes it as a composition.

A ReUI Command block reused a customized Button and the local Dialog in both provider scopes. Third-party blocks can add dependencies, explicit styles or their own portal destinations. Review the diff, decline overwrites of local UI and verify keyboard behavior and popup colors. Configure independent portals in the intended scope.

## Public API for v1

The `fluent` registry item installs the theme and the following public API under your components alias.

| Module | Public exports | Contract |
|---|---|---|
| `fluent/FluentDocumentProvider` | `FluentDocumentProvider`, `FluentDocumentProviderProps` | Required `theme` (complete Fluent UI `Theme`) and `children`. Optional `mode` (light or dark), `dir` (ltr or rtl) and `className`. |
| `fluent/FluentSectionProvider` | `FluentSectionProvider`, `FluentSectionProviderProps` | Same props plus optional `idPrefix` for Fluent IDs. |
| `fluent/radius-tokens` | `SHADCN_FLUENT_RADIUS_TOKENS` | Large, XLarge and 2XLarge radii of 6, 8 and 12 px respectively. |

The styling contract includes the `fluent` scope, `data-token-boundary`, `data-card-selection` and the [51 classes below](#fluent-classes). Treat the theme mode helpers, generated selectors and keyframe names as implementation details.

### Keyboard limitations in the reference controls

- **Calendar Single** can highlight a new day after an arrow key while DOM focus stays on the previous day. Enter can then deselect the previous date and move focus to the document. Verify keyboard selection in your app before relying on this control.
- **Toast** restores focus to the trigger after F6, Tab to the close button and Escape. Moving focus directly to the close button in code skips that return path. Check [the keyboard steps](playground/README.md#keyboard-and-narrow-screen-checks) when upgrading.

## Fluent classes

The registry supplies these classes inside the Fluent provider. Keep complete class names in scanned files. Built-in buttons, menu items, options and toggles use the control's native, ARIA and Base UI states automatically. Use real buttons, links and labelled inputs so the same actions work with a keyboard.

| Target | Classes and behavior |
|---|---|
| [Alert](playground/src/demos/AlertIntents.tsx) | `fluent-intent-info` (neutral default), `fluent-intent-success`, `fluent-intent-warning`, `fluent-intent-error`. The destructive variant defaults to error. Include an icon and a descriptive title. |
| [Card](playground/src/demos/CardAppearances.tsx) | Default filled, `fluent-card-filled-alternative`, `fluent-card-outline`, `fluent-card-subtle`. Wrap a navigable card in a link. For selection, mark a labelled native checkbox with `data-card-selection` in the header or directly in the card. Its checked and disabled states drive the surface. |
| [Table](playground/src/demos/TableDensity.tsx) | Apply `fluent-table-card` to Table for a rounded scrolling surface. Combine with `fluent-table-small` or `fluent-table-extra-small` to resize rows, headers and corners. Put `aria-sort` on sortable column headers. |
| [Fields](playground/src/demos/FieldAppearances.tsx) | Default outline, `fluent-field-underline`, `fluent-field-filled-lighter`, `fluent-field-filled-darker`. Apply to the visible frame, e.g. InputGroup or SelectTrigger. Keep `aria-invalid` on the actual input. |
| [Tooltip](playground/src/demos/local/extras/tooltip.tsx) | The popup and arrow follow the provider surface by default. Use `<TooltipContent className="fluent-tooltip-inverted">Add to library</TooltipContent>` to invert both. |
| [Toast](playground/src/demos/local/extras/toast.tsx) and [Sonner](playground/src/demos/local/extras/sonner.tsx) | Both use the Alert corner radius. Apply `fluent-toast-inverted` to Toast or call `toast("Saved", { className: "fluent-toast-inverted" })` for one Sonner notification. Toast also supports `fluent-toast-fade`. |
| Custom actions | `fluent-interactive`, `fluent-interactive-subtle`, `fluent-link`, `fluent-focus`, `fluent-focus-inset`. Use `border` with `fluent-border-subtle` or `fluent-border-interactive`. |
| Custom colors | `fluent-surface-inverted`, `fluent-surface-brand-subtle`, `fluent-status-success`, `fluent-status-warning`, `fluent-status-error`. For text only use `fluent-foreground-brand`, `fluent-foreground-success`, `fluent-foreground-warning`, `fluent-foreground-error` or `fluent-foreground-invalid`. |

### Typography

Wrap the content in `<article className="fluent-typography">` to use [Fluent document styles](playground/src/demos/local/documented/typography-demo.tsx). This keeps the surrounding app's headings and table controls independent.

| Content | Fluent UI style |
|---|---|
| H1, H2, H3 | Title 1, Title 2, Title 3 |
| H4, H5, H6 | Subtitle 1, Subtitle 2, Body 1 Strong |
| Paragraphs, block quotes, lists, tables and data cells | Body 1 |
| Strong text, definition terms, table headers | Body 1 Strong |
| Small text, figure and table captions | Caption 1 |
| Code, preformatted text, keyboard input | Body 1 with the provider's monospace family |
| Lead paragraph (`p.text-xl`), large text (`div.text-lg.font-semibold`) | Body 2, Subtitle 2 |

For individual elements, choose one of the 17 roles from `typographyStyles`.

| Role | Classes |
|---|---|
| Display and large title | `fluent-type-display`, `fluent-type-large-title` |
| Title | `fluent-type-title-1`, `fluent-type-title-2`, `fluent-type-title-3` |
| Subtitle | `fluent-type-subtitle-1`, `fluent-type-subtitle-2`, `fluent-type-subtitle-2-stronger` |
| Body | `fluent-type-body-1`, `fluent-type-body-1-strong`, `fluent-type-body-1-stronger`, `fluent-type-body-2` |
| Caption | `fluent-type-caption-1`, `fluent-type-caption-1-strong`, `fluent-type-caption-1-stronger`, `fluent-type-caption-2`, `fluent-type-caption-2-strong` |

## Migrating from pre-v1

**Migration is manual.** Installing `fluent` leaves old files and aliases behind. These steps cover `theme` and `theme-src-app` from `14eb354`. Use the exact revision originally installed if it differs.

1. Save a complete checkpoint with local edits and the lockfile. Also recover your app stylesheet **from before the old install**. The previous item could overwrite custom aliases such as `--color-primary`. If the original is missing, establish the intended values before removing declarations.
2. In the source checkout, inspect `git show 14eb354:registry.json` for your item. Compare the ten CSS files under `styles/shadcn-ui-fluent/` with `git show 14eb354:theme/css/NAME`, replacing `NAME` with each filename. Move local changes into app CSS. Stop on unknown differences. Remove only confirmed obsolete sheets. Preserve notices and provider edits.
3. Remove the old import of `../styles/shadcn-ui-fluent/tailwind.css` for `theme` or `../../styles/shadcn-ui-fluent/tailwind.css` for `theme-src-app`. Check both quote styles. Compare the affected `@theme inline` block with the old `cssVars.theme` by name and value. Restore overwritten aliases and remove only verified additions. Preserve later blocks, local edits and unrelated `--nova-*` variables. Check for duplicate `dark` variants across imports.
4. [Preview and install](#upgrade-or-reinstall-a-registry-item) the new item. The project copyright has changed. If prompted about `styles/shadcn-ui-fluent/LICENSE`, compare it with `git show 14eb354:LICENSE`. Accept the replacement only for an unmodified copy. Review local changes separately and keep the third-party notices. Merge local provider edits under your components alias and update imports. If you used the archive, replace package imports and remove its CSS import and dependency once unused. Review existing modifiers against the [Fluent classes](#fluent-classes).
5. Compare against a clean install with the same Nova configuration and customizations. Check UI files, providers, licenses, CSS, dependencies and lockfile. Rebuild any [embedded stylesheet](docs/embedded.md). Verify keyboard focus and popups in both themes.

For v0.9.0, replace `data-skin="fluent"` and the copied `PortalBoundary` with the appropriate provider. Replace styling attributes such as `data-intent="success"` with `className="fluent-intent-success"` and map `data-appearance` to the corresponding component class. Preserve Nova's own slots, variants and state. Replace generated aliases such as `var(--fluent-colorBrandBackground)` with `var(--colorBrandBackground)`. The [migration tests](scripts/fluent-upgrade.test.mjs) cover the two later registry items.

### Rollback

Restore the complete checkpoint, including removed sheets, imports, aliases, providers, configuration, manifest and lockfile. Remove only files added by the migration. Reinstall locked dependencies and rebuild. Restore matching server markup, JavaScript and CSS together, then verify both modes and open popups.

## Development and license

See [Contributing](CONTRIBUTING.md) for registry generation, browser checks and review criteria. The [initial comparison](docs/nova-fluent/results.md), [interaction checks](docs/nova-fluent/states.md) and [release candidate report](docs/nova-fluent/rc1.md) record coverage, measurements and known differences at each stage.

[MIT](LICENSE). Keep the included Fluent UI and shadcn notices when redistributing files.
