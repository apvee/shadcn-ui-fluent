# Fluent Design for shadcn/ui

[Install](#install-into-an-existing-base-nova-app) · [Providers](#wrap-the-app-in-fluentprovider) · [Next.js](#server-rendering-with-nextjs-app-router) · [SPFx](#multiple-roots-and-sharepoint-framework) · [Class reference](#class-reference) · [Tokens](#tokens-and-tailwind) · [Migration](#migrating-from-pre-v1)

Apply Fluent Design to unmodified **Base Nova** components with Tailwind CSS 4. Microsoft’s `FluentProvider` supplies the theme. Keep your existing components, application state and theme selector. The CSS maps the provider’s variables to semantic colors, typography, elevation, [directional spacing](#spacing-and-motion) and interaction states.

| Application | Choose |
|---|---|
| A Vite app or server-rendered page with one theme for the document | [FluentDocumentProvider](#wrap-the-app-in-fluentprovider) |
| A client-side widget, web part or independently themed region | [FluentSectionProvider](#independent-sections-and-popups) |
| An app with an existing Microsoft provider | [Reuse FluentProvider](#reuse-an-existing-fluentprovider) |

Once installed, keep writing ordinary components such as `<Button>Save changes</Button>`. For custom text, use a [typography role](#typography) and a [foreground utility](#custom-and-copied-components).

## Requirements

- Use React and React DOM together. React 19.2.3 is the reference for the complete catalog of 64 Base Nova modules. React 18.3.1 has [client-side composition limits](#react-1831-and-refs). React 17 is outside the supported range.
- Compile the registry TSX with the automatic JSX runtime or a framework that handles preserved JSX. The archive ships compiled ESM for applications using classic JSX.
- Use Tailwind CSS 4 (tested with 4.3.5), Base UI 1.9.0 and Fluent UI React v9 (`@fluentui/react-components` 9.75.3). The package peer ranges are `~1.9.0` for Base UI, `^9.75.3` for Fluent and `^18.3.1 || ^19.0.0` for React and React DOM.
- Keep one resolved copy of each runtime and its contexts within the app. In particular, the section and its controls must resolve the same Base UI modules. Use matching React types. Check with `npm ls react react-dom @base-ui/react @fluentui/react-components` or your package manager’s equivalent.
- Use a browser with CSS `color-mix()` in OKLab for derived shades. Custom numeric spacing needs CSS typed arithmetic. Sibling spacing also needs `@scope`. Browsers missing these features keep the corresponding Tailwind spacing. The [embedded stylesheet](docs/embedded.md) requires `@scope` with scope limits for isolation.

## Install into an existing Base Nova app

Check that `components.json` uses `"style": "base-nova"` and `"cssVariables": true` under `tailwind`. Keep the project's existing aliases and stylesheet path. Choose one delivery method. For an unreleased checkout, use the [local registry](#try-the-registry-locally) or [package archive](#manual-installation-from-the-archive).

### Install with the shadcn CLI

Choose the registry item from `tailwind.css` in `components.json`. Use these commands when the desired revision is available on GitHub.

| Main stylesheet | Command from your app | Import written by the CLI |
|---|---|---|
| `src/index.css` or `app/globals.css` | `npx shadcn@4.24.1 add apvee/shadcn-ui-fluent/theme` | `@import "../styles/shadcn-ui-fluent/tailwind.css";` |
| `src/app/globals.css` | `npx shadcn@4.24.1 add apvee/shadcn-ui-fluent/theme-src-app` | `@import "../../styles/shadcn-ui-fluent/tailwind.css";` |

These commands read the repository’s default branch. For a build from a different revision, use a matching published ref such as `"apvee/shadcn-ui-fluent/theme#REF"` with a full commit SHA in place of `REF`. For an unpublished checkout use the [local build](#try-the-registry-locally).

Start with a clean working tree. For an existing installation, [preview the upgrade](#upgrade-or-reinstall-a-registry-item) first. Both items install the same 17 files in two locations.

| Registry target | Installed files |
|---|---|
| `~/styles/shadcn-ui-fluent/` | Ten stylesheets and three license files under `styles/shadcn-ui-fluent/` at the app root |
| `@components/fluent/` | `FluentDocumentProvider.tsx`, `FluentSectionProvider.tsx`, `theme-mode.ts` and `radius-tokens.ts` under the directory configured by `aliases.components` in `components.json` |

For example, with `"components": "@/components"` and `@/*` mapped to `./src/*`, the four TypeScript files land in `src/components/fluent/`. If `@/*` maps to `./*`, they land in `components/fluent/`. The stylesheet location stays the same.

1. Review the diff after the CLI runs. The items request `@fluentui/react-components` and `@base-ui/react` by name to reuse existing dependencies. Check their resolved versions against the [requirements](#requirements). Pin compatible versions in the app if necessary.
2. Check that the stylesheet imports the theme once, after Tailwind, animation and shadcn imports. For a different folder depth adjust the relative path.
3. Review the first `@theme inline` block. The registry merges 53 mappings and may replace custom font, color, shadow or radius aliases. Preserve unrelated declarations and the Nova `:root` and `.dark` defaults. Keep all 53 managed aliases in the first block. A new block before it can cause shadcn to duplicate the mappings on reinstall.
4. Keep local style overrides in app CSS. Check both destinations for skipped changes, even if the CLI exits successfully.
5. [Mount the provider](#wrap-the-app-in-fluentprovider) in your own entry point. The registry leaves `main.tsx`, `App.tsx`, `layout.tsx` and your theme manager in your hands.

### Upgrade or reinstall a registry item

Commit or back up your app first. Run these previews from the directory containing `components.json`. This example uses `src/index.css` and `@/components` under `src/`. Choose the [item for your stylesheet](#install-with-the-shadcn-cli) and use the same commit SHA or [local registry file](#try-the-registry-locally) throughout the upgrade. Replace `REF` below with the full SHA of the published commit you want to install.

```sh
npx shadcn@4.24.1 add "apvee/shadcn-ui-fluent/theme#REF" --dry-run
npx shadcn@4.24.1 add "apvee/shadcn-ui-fluent/theme#REF" --diff src/index.css
npx shadcn@4.24.1 add "apvee/shadcn-ui-fluent/theme#REF" --diff src/components/fluent/FluentDocumentProvider.tsx
```

`--dry-run` lists the proposed file actions, dependencies and CSS variable count. Use `--diff` with each changed path from that list. Without a path, shadcn 4.24.1 shows only the first five files and omits the app stylesheet. Neither preview checks for obsolete files or confirms which mappings take effect.

1. Check the app stylesheet before reinstalling. Keep one unconditional, double-quoted theme import after the other imports and before any rules. A formatter switching to single quotes can cause a duplicate on reinstall. Remove only redundant copies by hand and preserve unrelated imports and comments.
2. Run the same `add` command without preview flags. Use `--overwrite` only if you have saved local edits and intend to replace every conflicting file. Otherwise review the prompts and merge skipped changes manually. [Migrate any providers left in the styles directory](#move-existing-registry-providers).
3. Recheck the import and compare the first top-level `@theme inline` block with `cssVars.theme` in the matching registry item. Keep each of the 53 mappings once. Preserve custom aliases and check later blocks for conflicting declarations or resets such as `--color-*: initial`.
4. Review the Git diff, new files, manifest and lockfile. The CLI can reuse an incompatible dependency, so check the [resolved runtime versions](#requirements). Repeat the preview and account for any remaining differences. Build the app and test both modes and open popups.

For rollback, restore the app and lockfile from your checkpoint and reinstall dependencies. Release root classes, component classes, portal containers, server HTML and hashed assets together. Keep the previous assets for open tabs until sessions expire. Restore the whole set together if a deployment fails.

### Move existing registry providers

1. Save a clean checkpoint or backup. Check `styles/shadcn-ui-fluent/` for `FluentDocumentProvider.tsx`, `FluentSectionProvider.tsx` and `theme-mode.ts`. Review any local edits and any files already present in the new `fluent/` directory under your components alias.
2. Install the matching registry item. Compare the old and new copies before replacing any local work. Keep both providers together with `theme-mode.ts` and `radius-tokens.ts`. Update all imports and re-exports to use the [new provider paths](#wrap-the-app-in-fluentprovider).
3. After confirming that nothing references the old copies and that local edits are preserved, remove only the obsolete TypeScript files from the styles directory. Keep the CSS, licenses and stylesheet import in place.
4. Review the diff, build your app and confirm that the mounted providers use the new paths.

### Try the registry locally

In a source checkout with Node 22.20.0 and pnpm 10.33.4, run `pnpm install --frozen-lockfile` followed by `pnpm build:registry`. Run this command from the consumer app, choosing `theme-src-app.json` instead for the nested App Router layout.

```sh
npx shadcn@4.24.1 add /absolute/path/to/checkout/dist/registry/theme.json
```

The entry file loads `fluent.generated.css`, `feedback.css`, `calendar.css`, `navigation.css`, `surfaces.css`, `table.css`, `actions.css`, `focus.css` and `fields.css` in order. Keep the single entry import.

### Manual installation from the archive

Skip this section for registry installs. After installing workspace dependencies in the matching checkout, run `pnpm --dir theme pack`. The prepack hook checks the generated CSS, copies this guide and rebuilds the ESM providers and declarations. If the CSS is stale, regenerate it with `pnpm build:theme` and review the changes before packing. The Node version pin applies only to the source workspace. Install the resulting archive in your React app. The manifest marks peers optional so importing the CSS does not force a React install. The providers require all four peers. With matching React and React DOM already installed, choose either package manager.

```sh
npm install /path/to/apvee-shadcn-ui-fluent-1.0.0.tgz @fluentui/react-components@9.75.3 @base-ui/react@1.9.0
# or
pnpm add /path/to/apvee-shadcn-ui-fluent-1.0.0.tgz @fluentui/react-components@9.75.3 @base-ui/react@1.9.0
```

```css
@import "tailwindcss";
@import "tw-animate-css";
@import "shadcn/tailwind.css";
@import "@apvee/shadcn-ui-fluent/tailwind.css";

@custom-variant dark (&:is(.dark *));
```

Keep the existing font imports, base rules and Nova values in `:root` and `.dark`. The package supplies its own `@theme inline` block. Remove only the local declarations it replaces. The 53 mappings comprise 32 colors, eight radii, three fonts, seven shadows and three inset shadows. For example, remove the local `--radius-lg: var(--radius)` alias and retain `--radius`. Preserve additional app aliases.

## Wrap the app in FluentProvider

Both named providers include Microsoft’s `FluentProvider`. Mount one document owner for a full-page app. Here is a Vite entry using the package.

```tsx
// src/main.tsx
import { createRoot } from "react-dom/client"
import { webLightTheme } from "@fluentui/react-components"
import { FluentDocumentProvider } from "@apvee/shadcn-ui-fluent/document"
import App from "./App"
import "./index.css"

createRoot(document.getElementById("root")!).render(
  <FluentDocumentProvider theme={webLightTheme}>
    <App />
  </FluentDocumentProvider>
)
```

For registry installs, replace the package provider imports throughout this guide with the individual module paths under your components alias. With `"components": "@/components"`, use the corresponding line below.

```tsx
import { FluentDocumentProvider } from "@/components/fluent/FluentDocumentProvider"
import { FluentSectionProvider } from "@/components/fluent/FluentSectionProvider"
```

The CLI resolves `@components` during installation. For example, with `"components": "~/shared/widgets"` and `~/*` mapped to `./src/*`, import Section from `~/shared/widgets/fluent/FluentSectionProvider` and Document from `~/shared/widgets/fluent/FluentDocumentProvider`. Each provider imports `./theme-mode` and `./radius-tokens` itself.

For the ESM package, prefer the `/document` or `/section` subpath to load only the desired implementation. The root also exports both named components and their types, `FluentDocumentProviderProps` and `FluentSectionProviderProps`.

| Prop | Meaning |
|---|---|
| `theme` (required) | A complete Microsoft `Theme`. Pass a new object for a new theme. |
| `children` (required) | React content in the scope. |
| `mode` | Optional `"light"` or `"dark"` override for mode-dependent styles. |
| `dir` | Optional `"ltr"` or `"rtl"`. Defaults to the inherited Fluent direction. Both providers synchronize Base UI direction. |
| `className` | Extra classes on the provider element. The separate portal destination receives the theme, mode and direction only. |
| `idPrefix` | Section only. Optional stable prefix for Fluent IDs, including the provider itself. |

Document renders children in the normal tree and keeps native body portals. On the client it applies the generated theme class, `fluent`, the resolved `dark` state and `dir` to `html`. It restores the previous state on cleanup. Any element in the document may inherit these styles. Give this owner exclusive control of those attributes. Pass `dir` to the provider and set `dir="ltr"` or `dir="rtl"` where content changes direction. Fluent layout uses logical properties. Icons, clipping and alignment inherit values from the nearest explicit direction within the scope. Check the original Tailwind directional variants separately. For mixed writing directions within an existing Microsoft provider, set `text-align: start` on your content wrapper so nested content follows its local direction. Keep preference persistence in your app and pass its result as props.

### Themes and mode

Choose `webLightTheme`, `webDarkTheme`, `teamsLightTheme`, `teamsDarkTheme` or `teamsHighContrastTheme` from Fluent. For a corporate accent, start from a complete theme. Supply the related states together and check contrast in each.

```tsx
import { webLightTheme, type Theme } from "@fluentui/react-components"

const companyTheme: Theme = {
  ...webLightTheme,
  colorBrandBackground: "#7c318a",
  colorBrandBackgroundHover: "#692975",
  colorBrandBackgroundPressed: "#52205c",
  colorCompoundBrandStroke: "#7c318a",
}
```

Pass `theme={companyTheme}` to either provider. Changing the object while keeping the provider mounted lets open popups update without losing input. Select a corresponding dark theme to change the palette. Changing `mode` alone only affects the CSS mode.

Both providers use `useMemo` to merge `SHADCN_FLUENT_RADIUS_TOKENS` last whenever the theme object changes. This preserves the original CSS scale even for custom themes. It sets `borderRadiusLarge` to 6 px, `borderRadiusXLarge` to 8 px and `borderRadius2XLarge` to 12 px. All other tokens keep your values. The merge leaves the original theme untouched.

These [radii](#corner-radii) also affect native Fluent UI controls in the same scope. For example, a Microsoft `<Avatar shape="square" size={96} />` uses `borderRadiusXLarge`, so its corners stay at 8 px even if the supplied theme specifies a different value. Keep controls that need the original radii in a separate theme scope.

Without an override, both providers read `colorNeutralBackground1` on the server and client. An opaque hex color (`#RGB`, `#RRGGBB`, or either with a fully opaque alpha suffix) is dark when its linear sRGB relative luminance is below 0.18. Equality counts as light. Translucent colors, CSS variables, named colors, `rgb()` and malformed color strings resolve to light. TypeScript enforces a complete `Theme`. JavaScript callers must supply the theme object, including its background and brand keys, even with an explicit mode. Use `mode="dark"` or `mode="light"` when this heuristic misses your intent. It never consults the DOM or OS preference.

### Independent sections and popups

Use Section for client-rendered siblings or a separately themed area within a document. Keep Nova content outside every Fluent scope. A descendant cannot cancel inherited Fluent rules by omitting the class.

```tsx
import { teamsDarkTheme, webLightTheme } from "@fluentui/react-components"
import { FluentSectionProvider } from "@apvee/shadcn-ui-fluent/section"
import { Button } from "@/components/ui/button"

export function Projects() {
  return (
    <>
      <FluentSectionProvider theme={webLightTheme} idPrefix="sales-">
        <Button>Sales</Button>
      </FluentSectionProvider>
      <FluentSectionProvider theme={teamsDarkTheme} idPrefix="finance-">
        <Button>Finance</Button>
      </FluentSectionProvider>
    </>
  )
}
```

Section leaves document theme classes and direction alone. Children mount only in the browser, inside the actual provider. A kept-mounted Base UI Popover portal establishes a separate destination under the owning document’s body for nested Base UI popups. Both roots have `data-apvee-section`. This routing relies on Base UI 1.9.0 behavior. Recheck it when upgrading. A plain nested FluentProvider can change inline colors while a dialog portaled to the body still uses the outer theme.

For third-party overlays, configure their container in the correct scope or render inline. Keep toast managers local to each instance. Modal focus, scroll locks, global shortcuts, cookies and stacking order may affect the entire page. Test sibling interaction after removing an open modal.

**Coordinate one open modal across independent roots.** Overlapping dialogs from separate bundles can both be hidden from assistive technology even while one has focus. Ask the active dialog to close and wait for DOM removal and focus restoration before opening another. Keep both roots mounted. If dialogs overlap, close both newest first and check keyboard access and scrolling before continuing.

**Shared pages need a scoped stylesheet.** Global Tailwind Preflight can change the host. A global `dark:` variant can also match a dark ancestor of a light section. For cooperative hosts and browsers supporting CSS `@scope` with scope limits, follow [the embedded CSS guide](https://github.com/apvee/shadcn-ui-fluent/blob/main/docs/embedded.md) in the matching checkout (`docs/embedded.md`).

1. Put competing host rules in an earlier layer. Compile one shared entry for all sections using `@custom-variant dark (&:is(:scope.dark *));`.
2. Run `node scripts/scope-section.mjs input.css output.css widget` on the compiled CSS. Replace the sample paths and build namespace.
3. Load only the scoped result. Test unlayered host rules, inline chart styles, fonts and the external popup destination. Section cannot isolate arbitrary host styles.

### Reuse an existing FluentProvider

If the app already owns a provider, keep its theme manager. To match Document and Section, spread `SHADCN_FLUENT_RADIUS_TOKENS` last into each complete theme. Import it from the package root as shown below or from `@/components/fluent/radius-tokens` for a registry install with the default components alias. Omitting the spread keeps the provider’s own radii.

Add `fluent` and the matching mode class to the provider. Use the same direction for Fluent and Base UI. Put `dir` on the first element with `fluent`. A direction set only outside that scope can leave arrows and alignment in their LTR defaults.

```tsx
import { FluentProvider, webLightTheme } from "@fluentui/react-components"
import { SHADCN_FLUENT_RADIUS_TOKENS } from "@apvee/shadcn-ui-fluent"
import { Button } from "@/components/ui/button"

const panelTheme = { ...webLightTheme, ...SHADCN_FLUENT_RADIUS_TOKENS }

export function SavePanel() {
  return (
    <FluentProvider theme={panelTheme} className="fluent" dir="ltr">
      <section className="fluent font-sans bg-background p-4 text-foreground">
        <Button>Save</Button>
        <span className="fluent-type-caption-1 fluent-foreground-success">
          All changes saved
        </span>
      </section>
    </FluentProvider>
  )
}
```

A body portal outside that element needs the same variables. For **one existing document owner**, set `applyStylesToPortals={false}` on the Microsoft provider, add a child like this and wrap the app in Base UI’s `DirectionProvider` with the same direction. Set `className={dark ? "fluent dark" : "fluent"}` on the provider and pass the same boolean to the child. Remove any competing code that writes theme classes or direction to the root.

```tsx
"use client"

import { useFluent, useIsomorphicLayoutEffect, useThemeClassName } from "@fluentui/react-components"

export function DocumentScope({ dark }: { dark: boolean }) {
  const name = useThemeClassName()
  const { dir, targetDocument } = useFluent()

  useIsomorphicLayoutEffect(() => {
    const html = targetDocument?.documentElement
    if (!html) return
    const added = ["fluent", name].filter(value => !html.classList.contains(value))
    const previousDark = html.classList.contains("dark")
    const previousDir = html.getAttribute("dir")
    html.classList.add(...added)
    html.classList.toggle("dark", dark)
    html.dir = dir
    return () => {
      html.classList.remove(...added)
      html.classList.toggle("dark", previousDark)
      if (previousDir === null) html.removeAttribute("dir")
      else html.dir = previousDir
    }
  }, [name, dir, targetDocument, dark])
  return null
}
```

For a local scope, keep the document untouched. Pass a local element to the Base UI portal’s `container` when you control it. If copied components hide their portal, replace that region’s provider with Section. Avoid stacking two providers for the same scope.

### Server rendering with Next.js App Router

Use Document for server-rendered pages. In the local Next.js 16.5.2 webpack check with React 19.2.3, the Microsoft theme import needed a client boundary. Keep the root layout on the server and import the Fluent theme in a client component. The App Router still renders that subtree into the initial HTML.

```tsx
// src/Providers.tsx
"use client"

import type { ReactNode } from "react"
import { webDarkTheme } from "@fluentui/react-components"
import { FluentDocumentProvider } from "@apvee/shadcn-ui-fluent/document"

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

Render `<ProjectDialog />` next to a page heading. Both the heading and trigger should appear before scripts run. After hydration, open the dialog and press Escape to return focus to the trigger.

Match the initial server and client theme, mode and direction. For a saved preference, pass a serializable choice from the layout and resolve it inside `Providers`. The server theme class and variables cover the provider subtree first. The generated class reaches `html` after mounting. Avoid guessing its name or reading browser preferences during the first render. If using Griffel server style extraction, coordinate the renderer and style insertion with the app’s streaming setup. The local check covered a single style bucket and a later text node. Test late component styles and navigation in your app.

### Multiple roots and SharePoint Framework

Use one stable CSS-safe prefix per mounted instance, even across independently built bundles. Give each React root its own `identifierPrefix` before rendering. For hydration, use the same prefix at server render and in `hydrateRoot`.

| ID source | Responsibility |
|---|---|
| FluentProvider, theme classes and Fluent IDs | Section’s `idPrefix` wraps Fluent in `IdPrefixProvider`. Omit it to preserve inherited or default behavior. With a direct provider, place `IdPrefixProvider` outside it. |
| React `useId` and Base UI IDs derived from it | Root `identifierPrefix`. A section prop cannot configure an existing root. |
| Literal IDs, labels and ARIA references | Generate unique IDs and update every reference in application code. |
| Vendor IDs, including SVG clip paths | Inspect the actual output. Separate Recharts 3.8.0 bundles can reuse clip IDs even with distinct chart IDs. Prefer a shared instance and a React-compatible `react-is`, then verify each chart. |

Share one instance of Keyborg across the page, for example by resolving each bundle’s import to the same module URL. Test keyboard navigation after disposing either root. With independent copies of Keyborg 3.498.0, the surviving root stopped receiving Fluent’s `data-fui-focus-visible` attribute. ID prefixes do not isolate this tracker.

For an SPFx host that provides React 18.3.1, the host owns React root creation, conversion to a complete Fluent v9 theme, updates and disposal. This example assumes a local `App` and the package distribution. In a registry app, use the [Section import under your components alias](#wrap-the-app-in-fluentprovider).

```tsx
import * as React from "react"
import { createRoot, type Root } from "react-dom/client"
import { webLightTheme } from "@fluentui/react-components"
import { BaseClientSideWebPart } from "@microsoft/sp-webpart-base"
import { FluentSectionProvider } from "@apvee/shadcn-ui-fluent/section"
import App from "./App"

export default class ExampleWebPart extends BaseClientSideWebPart<{}> {
  private root?: Root

  public render(): void {
    const prefix = `wp-${this.instanceId}-`
    this.root ??= createRoot(this.domElement, { identifierPrefix: prefix })
    this.root.render(
      <FluentSectionProvider theme={webLightTheme} idPrefix={prefix}>
        <App />
      </FluentSectionProvider>
    )
  }

  protected onDispose(): void {
    this.root?.unmount()
    this.root = undefined
  }
}
```

SPFx 1.24.x is a simulated integration target. The local `@microsoft/sp-webpart-base@1.24.0` manifest declares React and React DOM 17.0.1. The test workspace resolves 18.3.1. Check the actual runtime and SDK support before using this example. React 17 is unsupported. A live SharePoint workbench or tenant has not been validated. Verify your host against [Microsoft’s SPFx compatibility matrix](https://learn.microsoft.com/en-us/sharepoint/dev/spfx/compatibility). SPFx through 1.23.x is outside this target. Test both orders of disposal with two web parts and an open modal. Verify styles, IDs, keyboard access and scroll restoration in the surviving instance.

### React 18.3.1 and refs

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

## Class reference

Both providers establish the `fluent` scope and apply `dark` when appropriate. The theme sets the native browser `color-scheme` to match each scope, including a light section on a dark host and its Base UI portals. In forced colors, the system controls the palette. These scope classes are separate from the 49 visual classes below.

| Starting point | What to do | What reaches the build |
|---|---|---|
| A stock Base Nova control, including one in a copied block | Keep its markup, slots, props and state. Use its normal API first. | Scoped overrides plus all 15 [component modifiers](#component-modifiers) |
| Text in your own markup | Pick one of the 17 [typography roles](#typography) for the element. | Detected Tailwind utilities |
| A copied or custom element with no matching stock part | Use standard Tailwind for layout and add one or more compatible [custom utilities](#custom-and-copied-components). | Only detected utilities from the 17 listed below |

Keep class names literal in scanned files. Choose one value per visual axis before calling `cn()`. It may keep two conflicting Fluent classes, and class order cannot reliably resolve them.

For example, keep a copied `Button` intact. Put a status class on its adjacent message. For an independent native action, add the interactive and focus classes to the button itself. Never invent shadcn slots to obtain styling.

### Layout and responsive classes

Base Nova chooses the classes for control sizes, icon sizes, padding and gaps. Fluent supplies the values for [mapped spacing steps](#spacing-and-motion), colors, typography, shadows and [corner radii](#corner-radii). Text can wrap differently when the font changes. Tailwind still owns structural sizing, container sizes and breakpoints.

With the default Tailwind scale, standard Fluent web themes and a 16 px root font size, plain text Buttons in the pinned Base Nova version have these dimensions in both skins.

| Button size | Height | Horizontal padding per side | Content gap |
|---|---:|---:|---:|
| Small (`sm`) | 28 px | 10 px | 4 px |
| Medium (`default`) | 32 px | 10 px | 6 px |
| Large (`lg`) | 36 px | 10 px | 6 px |

Use classes such as `md:h-12 md:pr-5` for responsive adjustments. Check icon alignment, target sizes and popup placement after changing spacing. A wider custom theme can make a fixed-width row overflow. Allow wrapping or provide a scrollable region with keyboard access.

With the Fluent web themes, field labels use 14 px type on a 20 px line. Hints and validation messages use 12 px type on a 16 px line. Inputs and textareas keep their larger mobile type. Base Nova sets `gap-2` on `Field` and `gap-0.5` on `FieldContent`. Set field orientation on `Field` and shared columns and spacing between fields on `FieldGroup`.

```tsx
<DialogContent className="md:max-w-2xl">
  <DialogHeader>
    <DialogTitle>Edit profile</DialogTitle>
  </DialogHeader>
  <FieldGroup className="grid gap-4 md:grid-cols-2">
    <Field>
      <FieldLabel htmlFor="first-name">First name</FieldLabel>
      <Input id="first-name" />
    </Field>
    <Field>
      <FieldLabel htmlFor="last-name">Last name</FieldLabel>
      <Input id="last-name" />
    </Field>
  </FieldGroup>
  <DialogFooter>
    <Button type="submit">Save changes</Button>
  </DialogFooter>
</DialogContent>
```

- **Forms.** A horizontal field shares space with its label. A responsive field stacks below its field group breakpoint. Use a shared grid or matching trigger widths if different controls must align. Selects can size to their content.
- **Cursors.** Within `.fluent`, enabled buttons, menu items, options, choice controls, sliders and their supported action labels show a pointer. The same rules cover popup actions such as the Dialog close icon. Text fields keep the text cursor and context menu targets use the context menu cursor. Use semantic controls and real disabled or read-only states. Drag, resize and other explicit cursor utilities take precedence over ordinary action defaults. For a custom label outside the stock field structure, check the associated control and set its cursor explicitly if needed.
- **Actions.** In Dialog and AlertDialog footers and in Alert actions, stock button heights act as minimums so long labels can wrap. Use the Button `size` prop or a responsive utility such as `md:h-12`. To shrink an action at a breakpoint, set both utilities, for example `md:h-7 md:min-h-7`. Check the longest translation at narrow widths.
- **Alerts.** Use `AlertAction` for a button or badge. Fluent reserves a column for the action and lets long labels wrap. For a group of actions, use a wrapping container inside `AlertDescription`.
- **Overlays.** Use `w-40 md:min-w-80` on a context menu for a wider desktop minimum. For a right Sheet use `data-[side=right]:md:w-96`. A fixed minimum such as `min-w-md` can exceed a mobile viewport. Prefer a responsive maximum such as `sm:max-w-md` on DialogContent.
- **Pagination.** For icon-only navigation, pass `size="icon"` and `text=""` to `PaginationPrevious` and `PaginationNext`. Keep their accessible labels. The theme centers both arrows when the label is empty or hidden on small screens.
- **Progress.** Pass `value={null}` when the total is unknown. The shipped Fluent styles animate the indicator and use a pulse for reduced motion. In the pinned Base Nova version the indeterminate indicator has no visible fill. Give the progress bar a visible label so its purpose is clear in both modes.
- **Trace and Questionnaire.** Keep a visually hidden suffix such as “opens in a new tab” in a direct `sr-only` child of `TraceTitle`. The theme contains it inside the truncated title. Choice shortcuts inherit the Questionnaire font. Other monospace text keeps the Fluent monospace token.
- **Tables.** Set row height on `TableRow` and cell padding on `TableCell`. In compact tables, add `md:h-12` on a header, `md:py-3` on a cell or `md:h-11` on a sort button. The compact defaults still apply below the breakpoint. Checkbox targets stay inside their cell. A copied Data Table often wraps `Table` in a bordered `overflow-hidden` container. Remove that extra frame when using `fluent-table-card` so it cannot clip the shadow. To keep the wrapper for Nova, add `in-[.fluent]:contents` to a purely decorative wrapper. Keep semantic roles and scroll behavior on a separate element.

### Component modifiers

Apply the literal name through `className` on the receiving component. For fields, use the control or painted group listed below. The outer `Field` wrapper only arranges the label and content. Tailwind prefixes such as `md:` apply to utilities, not these fixed selectors.

| Receiver | Class | When to use it |
|---|---|---|
| Toast | `fluent-toast-inverted` | Pair an inverted surface with matching title, description and close control |
| Toast | `fluent-toast-fade` | Fade a single notification in place. Use `limit={1}` on `ToastProvider`. Leave this class off stacks to preserve their movement |
| Alert | `fluent-intent-info` | Neutral information, including an explicit neutral override on a destructive Alert |
| Alert | `fluent-intent-success` | Confirm completion |
| Alert | `fluent-intent-warning` | Flag a risk that needs attention |
| Alert | `fluent-intent-error` | Explain a failure or blocked operation |
| Card | `fluent-card-filled-alternative` | Separate a group with a secondary fill |
| Card | `fluent-card-outline` | Draw a boundary on a transparent surface |
| Card | `fluent-card-subtle` | Reduce visual weight without a resting shadow |
| Single-line control | `fluent-field-underline` | Emphasize the bottom edge of an inline editor |
| Control or group | `fluent-field-filled-lighter` | Use the base fill (`--background`) against a contrasting host |
| Control or group | `fluent-field-filled-darker` | Use the muted fill (`--muted`) for greater separation |
| Table | `fluent-table-card` | Put the elevated surface on the scroll container |
| Table | `fluent-table-small` | Compact rows with a 34 px minimum height |
| Table | `fluent-table-extra-small` | Dense rows with a 24 px minimum height, 12/16 px text and no row separators |

- **Alert** defaults to neutral unless destructive. Choose the announcement role according to urgency. A color change does not change semantics.
- **Card** defaults to filled. Keep the stock size prop. For link feedback, make the Card a direct child of an anchor with `href`. For selection, add `relative` on Card and `data-card-selection` on its native checkbox. The marker is presence-based. Remove it to opt out. Keep selectable Cards as siblings because an ancestor Card sees descendant state.
- **Fields** default to outline. Place the class on Input, Textarea, InputGroup, ComboboxInput, NativeSelect or SelectTrigger. Use InputGroup for compound frames. ComboboxInput forwards the class to the group and NativeSelect to the wrapper. Both filled variants hide the resting stroke outside forced colors. Multiline fields keep the outline if given underline.
- **Table** defaults to a flat surface. Base Nova sets `h-10` on headers and `p-2` on cells. Content, padding and checkbox targets can make rows taller. Combine the card surface with either compact density on Table. For simultaneous parent and child expansion keep the parent trigger within two wrappers of its cell.

```tsx
<>
  <Alert className="fluent-intent-warning">
    <AlertTitle>Subscription expiring</AlertTitle>
  </Alert>
  <InputGroup className="fluent-field-filled-lighter">
    <InputGroupInput aria-label="Project" />
  </InputGroup>
  <Table className="fluent-table-card fluent-table-small">
    <TableBody>{rows}</TableBody>
  </Table>
</>
```

Use separate Cards for navigation and selection. Wrap the checkbox in its label to keep the selection cursor and disabled state consistent.

```tsx
<>
  <a href="/reports" className="block rounded-xl fluent-focus">
    <Card className="fluent-card-subtle">
      <CardContent>Open reports</CardContent>
    </Card>
  </a>
  <Card className="relative fluent-card-outline">
    <CardContent>
      <label>
        <input type="checkbox" data-card-selection /> Include weekly report
      </label>
    </CardContent>
  </Card>
</>
```

### Typography

Choose the HTML element for its meaning and the class for its appearance. Each role sets font family, size, weight and line height. Values below are web defaults in CSS pixels and numeric weights. A provider can change the underlying tokens.

| Class | Size / line height | Weight | Typical use |
|---|---:|---:|---|
| `fluent-type-body-1` | 14 / 20 | 400 | Ordinary control or paragraph text |
| `fluent-type-body-1-strong` | 14 / 20 | 600 | Field label |
| `fluent-type-body-1-stronger` | 14 / 20 | 700 | Emphasis in body text |
| `fluent-type-body-2` | 16 / 22 | 400 | Reading text |
| `fluent-type-caption-1` | 12 / 16 | 400 | Supporting description |
| `fluent-type-caption-1-strong` | 12 / 16 | 600 | Compact label |
| `fluent-type-caption-1-stronger` | 12 / 16 | 700 | Emphasized count |
| `fluent-type-caption-2` | 10 / 14 | 400 | Short secondary metadata |
| `fluent-type-caption-2-strong` | 10 / 14 | 600 | Small annotation label |
| `fluent-type-subtitle-1` | 20 / 28 | 600 | Section heading |
| `fluent-type-subtitle-2` | 16 / 22 | 600 | Card heading |
| `fluent-type-subtitle-2-stronger` | 16 / 22 | 700 | Prominent group label |
| `fluent-type-title-1` | 32 / 40 | 600 | Page heading |
| `fluent-type-title-2` | 28 / 36 | 600 | Major section |
| `fluent-type-title-3` | 24 / 32 | 600 | Panel title |
| `fluent-type-large-title` | 40 / 52 | 600 | Landing title |
| `fluent-type-display` | 68 / 92 | 600 | Short display heading on a wide layout |

```tsx
<h2 className="fluent-type-subtitle-1 md:fluent-type-title-3">Recent imports</h2>
```

Explicit `font-semibold`, `font-mono` and `leading-6` can override individual properties. `text-lg` sets size and line height. `text-[40px]` changes size alone.

### Custom and copied components

Leave reused Base Nova parts intact. Style independent elements in your own source. A custom class cannot supply missing keyboard behavior or ARIA semantics. Keep the default Nova appearance usable when the Fluent scope is removed.

When a copied element needs a different color outside Fluent, scope the Tailwind color to that case. For example, `className="not-in-[.fluent]:text-destructive fluent-foreground-invalid"` uses the ordinary destructive color outside a Fluent ancestor and the provider’s validation color inside one. Combining two unconditional color utilities can let the Tailwind color win in both modes. Keep both names literal in your scanned source. The example works without the Playground wrapper or its layout stylesheet.

| Class | Put it on | Purpose |
|---|---|---|
| `fluent-surface-inverted` | Panel | Inverted background with matching text |
| `fluent-surface-brand-subtle` | Highlighted region | Soft brand fill with readable foreground |
| `fluent-foreground-brand` | Text or icon | Brand emphasis without link behavior |
| `fluent-foreground-success` | Result text | Successful outcome |
| `fluent-foreground-warning` | Advisory text | Warning that needs attention |
| `fluent-foreground-error` | Failure message | Operation failed |
| `fluent-foreground-invalid` | Field error | Invalid input. Associate the message with the control using `aria-describedby` |
| `fluent-border-subtle` | Panel with `border` | Decorative edge |
| `fluent-border-interactive` | Interactive control with `border` | Edge color that follows interaction state |
| `fluent-status-success` | Inline status | Completed or available |
| `fluent-status-warning` | Inline status | At risk or needs review |
| `fluent-status-error` | Inline status | Failed or unavailable |
| `fluent-link` | Anchor with `href` | Underlined navigation with hover and press colors |
| `fluent-interactive` | Native action | Opaque control with interaction states |
| `fluent-interactive-subtle` | Secondary action | Transparent resting state with interaction feedback |
| `fluent-focus` | Focusable element | Keyboard outline 2 px outside the edge |
| `fluent-focus-inset` | Focusable element | Keyboard outline inset by the stroke width for clipped containers |

Status classes pair text, background and a thin border. Include visible status text. Foreground classes set only color, which icons can inherit with `currentColor`. Border classes need a width. Check essential control boundaries separately, for example with `border-input`. Use standard utilities for spacing, radius and elevation.

```tsx
<Card>
  <CardHeader><CardTitle>Import</CardTitle></CardHeader>
  <CardContent className="flex items-center gap-2">
    <span className="rounded-sm px-2 fluent-type-caption-1 fluent-status-error">
      Import failed
    </span>
    <button
      type="button"
      className="rounded-md px-3 py-1 fluent-interactive-subtle fluent-focus"
      onClick={retry}
      disabled={busy}
    >
      Retry
    </button>
  </CardContent>
</Card>
```

For a native toggle, expose state through the button and retain a visible cue. Here `pinned` and `setPinned` are the application’s state and setter.

```tsx
<button
  type="button"
  aria-pressed={pinned}
  onClick={() => setPinned(!pinned)}
  className="rounded-md border px-3 py-1 fluent-interactive fluent-border-interactive fluent-focus-inset"
>
  Pin report {pinned && <span aria-hidden="true">✓</span>}
</button>
```

- Keep boxed status, foreground and action paint on separate elements. Avoid automatic label, menu and description selectors on the same element as competing utilities.
- Use ordinary brand, link and foreground colors on verified backgrounds, cards and popovers. Recheck contrast on muted surfaces and during row hover, expansion and selection. Use paired status colors or inherited ink with a visible cue if a state loses contrast. On inverted and highlighted panels use inherited underlined link text with a locally contrasting focus outline.
- The interactive backgrounds and border recognize `aria-current="page"`, `aria-current="location"`, `aria-selected="true"` and `aria-pressed="true"`. Keep a visible marker for current, selected or toggled items. Disabled takes priority over press, hover and persistent states. Expansion alone does not select. The app must prevent disabled activation. Use a visible label with descendant focus styling for a hidden radio.
- Tailwind detects complete class literals. Prefer `ready ? "fluent-status-success" : "fluent-status-warning"` over dynamic concatenation. For ignored sources, add an explicit `@source` path relative to the main stylesheet. Fixed colors in precompiled third-party CSS need separate handling.

## Tokens and Tailwind

Use standard utilities first. The theme maps `bg-primary` to a fill, `text-primary-foreground` to its label, `rounded-lg` to an 8 px default and `shadow-md` to Fluent shadow8. The 26 numbered color families use Fluent anchors at 500. Mixing the anchors with white or black in OKLab gives 11 shades per family, 286 in all. Absolute white and black retain Tailwind’s `#fff` and `#000` defaults, including in dark mode. Use semantic pairs such as `bg-background text-foreground` for surfaces that change with the theme. Check contrast for each actual foreground and background pair.

| Need | Example |
|---|---|
| Normal panel | `rounded-lg border border-border bg-card text-card-foreground shadow-md` |
| Supporting information | `text-muted-foreground` for secondary text or a stock Alert with `fluent-intent-info` |
| Decorative edge | `border in-[.fluent]:border-(color:--colorNeutralStroke2)` or `border fluent-border-subtle` |
| Provider density | `px-(--space-x-md) py-(--space-y-md)` |
| Stroke and duration | `border-(length:--stroke-thin) duration-(--duration-fast)` |
| Motion | `transition-colors ease-in-out motion-reduce:transition-none` |
| Font size only | `in-[.fluent]:text-(length:--fontSizeBase500)` |
| Secondary foreground | `text-foreground in-[.fluent]:text-(color:--colorNeutralForeground2)` |
| SVG stroke width | `in-[.fluent]:[stroke-width:var(--strokeWidthThin)]` |
| Placeholder | `in-[.fluent]:placeholder:text-(color:--colorNeutralForeground4)` |
| Extended radius | `rounded-4xl` |
| Provider motion | `in-[.fluent]:duration-(--durationGentle) in-[.fluent]:ease-(--curveLinear) motion-reduce:transition-none` |
| Brand elevation | `in-[.fluent]:shadow-(--shadow8Brand)` |

Use a stock Button for a primary action, Dialog for overlays and Skeleton for a loading placeholder. Give decorative icons `aria-hidden="true"` and inherit text color with `currentColor`. Pair a native input with a visible label, use `disabled` for unavailable fields and associate visible error text through `aria-describedby` and `aria-invalid`. A hidden radio needs a visible focus indicator on its label.

### Corner radii

These are the web theme values with [Document or Section](#themes-and-mode) or a [manually merged theme](#reuse-an-existing-fluentprovider). Each utility reads a distinct token, even when the values coincide.

| Tailwind utility | Fluent variable | Radius |
|---|---|---:|
| `rounded-xs` | `--borderRadiusSmall` | 2 px |
| `rounded-sm` | `--borderRadiusMedium` | 4 px |
| `rounded-md` | `--borderRadiusLarge` | 6 px |
| `rounded-lg` and the base `--radius` | `--borderRadiusXLarge` | 8 px |
| `rounded-xl` | `--borderRadius2XLarge` | 12 px |
| `rounded-2xl` | `--borderRadius3XLarge` | 16 px |
| `rounded-3xl` | `--borderRadius4XLarge` | 24 px |
| `rounded-4xl` | `--borderRadius5XLarge` | 32 px |

The pinned Base Nova components use these utilities inside Fluent.

- Standalone Button uses `--radius-md` (6 px) for `xs` and `sm`, and `rounded-lg` (8 px) for `default` and `lg`. The corresponding icon sizes follow the same scale.
- Badge uses `rounded-4xl` for a pill. The Progress track uses `rounded-full`.
- Card uses `rounded-xl` at both sizes. Its `--card-spacing` sets the main gap and content insets to four Tailwind spacing units by default and three with `size="sm"`.
- Dialog and AlertDialog use `rounded-xl`, `p-4` and `gap-4`. Their footers reach the outer edges.

The optional `fluent-table-card` surface rounds the scroll container to 4 px by default and 2 px with either compact density.

### Spacing and motion

Keep the original Tailwind padding, margin, gap and sibling spacing classes. Inside `.fluent`, mapped numeric steps read the local provider’s horizontal and vertical spacing. Outside Fluent, the same classes use Tailwind’s spacing. This also works for external registry components and Streamdown when their class names are in the app’s Tailwind scan. Precompiled third-party styles, inline lengths and custom CSS keep their own rules. The existing stylesheet import is sufficient.

```tsx
import { FluentDocumentProvider } from "@apvee/shadcn-ui-fluent/document"
import { webLightTheme } from "@fluentui/react-components"

const customTheme = {
  ...webLightTheme,
  spacingHorizontalM: "15px",
  spacingVerticalM: "9px",
};

export function Layout() {
  return (
    <FluentDocumentProvider theme={customTheme}>
      <div className="flex gap-3 p-4" />
      <div className="space-y-4 md:space-y-0 md:space-x-3" />
      <div className="px-(--space-x-md) py-(--space-y-sm)" />
      <div className="h-8 px-3" />
    </FluentDocumentProvider>
  )
}
```

At a 16 px root, `gap-3` sets a 15 px column gap and a 9 px row gap. The `p-4` step uses the unchanged L tokens. In `h-8 px-3`, height stays at 32 px because `h-8` still uses Tailwind’s `--spacing`. The two horizontal insets use the custom 15 px token. At a 20 px root the same box is 40 px high with 18.75 px insets.

**Use CSS pixel lengths for all 20 Fluent spacing tokens**, including zero (`"0px"`) and fractional values. Each numeric step scales once using the root font, for example `calc(var(--space-x-md) / 16px * 1rem)`. Relative units and expressions such as `rem`, `em`, `calc()` and `var()` are outside this token contract. An already relative value can scale twice. To use the provider’s exact length without root scaling, use an explicit axis alias. The third example reads horizontal M and vertical S directly, 15 px and 8 px at either root size.

| Axis suffix | `2xs` | `xs` | `sm-nudge` | `sm` | `md-nudge` | `md` | `lg` | `xl` | `2xl` | `3xl` |
|---|---|---|---|---|---|---|---|---|---|---|
| Tailwind step | 0.5 | 1 | 1.5 | 2 | 2.5 | 3 | 4 | 5 | 6 | 8 |
| Fluent suffix | XXS | XS | SNudge | S | MNudge | M | L | XL | XXL | XXXL |
| Web default (px) | 2 | 4 | 6 | 8 | 10 | 12 | 16 | 20 | 24 | 32 |

- Horizontal and vertical steps apply independently to physical and logical edges. Use `ps-3` and `pe-3` for inline edges that follow direction. Negative margins and negative sibling spacing use the corresponding negative length.
- Pseudo-elements inherit the same spacing. For example, `before:mr-4` and `after:ml-1` use horizontal L and XS. The stock Marker separator has its own logical margins to keep the lines aligned in both directions.
- `space-x-*` and `space-y-*` use CSS `@scope` to apply logical margins to direct children except the last. Each axis has its own reverse flag. Use `space-x-reverse` or `space-y-reverse` for reversed layouts. The second example resets the vertical margin at `md` and adds horizontal spacing. Use `gap` for wrapping layouts.
- Unmapped steps such as `3.5` and `7`, explicit values such as `p-[13px]`, `gap-[7px]` and `space-x-(--custom-space)`, and keywords such as `m-auto` keep their Tailwind meaning. Widths, heights, offsets, translations and line heights remain independent of Fluent spacing. The theme leaves `--spacing` unchanged. The stock Card’s `--card-spacing` is an explicit Tailwind calculation.
- A specific Tailwind spacing token such as `--spacing-3` takes precedence for that step. A property-specific token such as `--padding-3` takes precedence over `--spacing-3` for padding only. The same priority applies to `--margin-*`, `--gap-*` and `--space-*`. With `@theme { --spacing-wide: 10px 20px; }`, both Nova and Fluent keep the two values together. `gap-wide` sets 10 px between rows and 20 px between columns. `p-wide` and `m-wide` apply 10 px to the top and bottom and 20 px to the left and right.
- Without CSS length division, Tailwind’s numeric values remain active in Fluent. Explicit aliases such as `px-(--space-x-md)` still read the provider’s tokens.

Stroke widths are thin and thick. The duration aliases are fast, normal and slow. With the standard shadcn animation imports, enter and exit use `durationFast` (150 ms on the web theme). Accordion and Collapsible use `durationNormal` (200 ms). Explicit `duration-300`, `duration-[375ms]` and animation-specific durations take precedence. Spin, ping and bounce use twice `durationUltraSlow`, pulse uses four times that value and caret blink keeps 1,250 ms. The animation plugin shares the duration utility with transitions. When combining an entrance animation with a transition on one element, set an explicit transition duration if you need separate timing.

Use `motion-reduce:animate-none` for decorative animation and handle script-driven motion separately. The theme shortens transitions on dialogs, sheets and drawers to preserve their close lifecycle. Indeterminate Progress pulses in place to keep the loading state visible.

### Shadows

`shadow-2xs` and `shadow-xs` read Fluent shadow2. `shadow` and `shadow-sm` read shadow4. The md, lg, xl and 2xl steps read shadow8, shadow16, shadow28 and shadow64. These tokens can include multiple layers with custom colors. An explicit color on legacy `shadow` uses Tailwind’s two-layer geometry. An opacity modifier alone, such as `shadow/50`, keeps the full Fluent elevation. Use `shadow shadow-black/50` for an explicit half-opacity tint. Sized elevations contain complete Fluent shadow strings. For a different tint on those elevations, supply the colored shadow in your Fluent theme. `shadow-inner` uses the neutral shadow key with Tailwind’s inset geometry. The three `inset-shadow-*` levels use thin stroke units for their offsets and blur.

Fluent elevations describe boxes. The six sized `drop-shadow-*` filters and five `text-shadow-*` levels keep Tailwind’s offsets, blur, colors and layer counts. Legacy `drop-shadow` retains both filters. Use an arbitrary shadow value for custom geometry and color together.

### Local token overrides

The 53 managed `@theme inline` mappings also resolve as CSS properties at each Fluent boundary. A component that reads only `--primary` or `--color-primary` sees the same fill as `bg-primary`. Direct reads of radius, font, shadow and inset shadow aliases work there too. The default font and monospace aliases follow `fontFamilyBase` and `fontFamilyMonospace`. Use native variables such as `var(--colorBrandBackground)` for Fluent-specific effects. Keep `--nova-*` private.

```css
.report {
  color: var(--color-card-foreground);
  background: var(--color-card);
  border-radius: var(--radius-lg);
  box-shadow: var(--shadow-sm);
  font-family: var(--default-font-family);
}
```

To change the brand for part of a Fluent scope, add `data-token-boundary` where you override the native values. This recomputes the semantic and Tailwind mappings so a primary Button uses the local colors at rest, on hover and when pressed. A nested `FluentProvider` also recomputes the mappings.

```css
.project-preview[data-token-boundary] {
  --colorBrandBackground: #7c318a;
  --colorBrandBackgroundHover: #692975;
  --colorBrandBackgroundPressed: #52205c;
}
```

If you set the same three properties on an unmarked descendant, the Button inherits the parent’s resolved `--primary` at rest. Hover and pressed states read `--colorBrandBackgroundHover` and `--colorBrandBackgroundPressed` directly, so they use the local colors. A popup takes its theme from the owner of its portal destination. Change that owner’s theme to update the popup.

Microsoft’s eight z-index references include numeric defaults for themes that omit those values. Use the complete reference, for example `var(--zIndexPopup, 2000)`. Background, content, overlay, popup, messages, floating, priority and debug default to 0, 1, 1000, 2000, 3000, 4000, 5000 and 6000 respectively. These values do not override the host’s stacking contexts or replace stock `z-*` utilities.

## Theme generation architecture

```text
Build
  @fluentui/react-theme 9.2.3 references and typography
    → semantic roles, runtime aliases and Tailwind utility definitions
    → fluent.generated.css
  fluent.generated.css + component sheets → Tailwind CSS 4 in your app

Runtime
  App theme + SHADCN_FLUENT_RADIUS_TOKENS → FluentProvider
    → --colorBrandBackground → --primary → bg-primary → Button at rest
    → --primary → --color-primary → external CSS
    → --spacingHorizontalM → --space-x-md → px-3 at the current root size
    → --colorBrandBackgroundHover → Button on hover
    → --colorBrandBackgroundPressed → Button when pressed
```

Microsoft’s provider supplies the native values. The distributed stylesheets only read them, and tests validate the references against `@fluentui/react-theme`. Shared mappings include `--background` from `--colorNeutralBackground1`, `--foreground` from `--colorNeutralForeground1`, `--primary-foreground` from `--colorNeutralForegroundOnBrand` and `--ring` from `--colorCompoundBrandStroke`. The app builds its own Tailwind output. No CSS generator runs in the browser.

## Migrating from pre-v1

**Upgrading from v0.9.0 requires changes to your app.** V1 drops standalone palettes and the old styling attributes. Update your entry point, component calls and custom selectors by hand. Keep the stock Base Nova component files.

1. [Preview and update the registry item](#upgrade-or-reinstall-a-registry-item) or [replace the archive](#manual-installation-from-the-archive). Keep one `tailwind.css` import and update all ten stylesheets together, including the entry file whose import order changed. Check the [runtime dependencies](#requirements) and the 53 Tailwind aliases.
2. Remove `data-skin="fluent"` and the copied `PortalBoundary` helper. Pass a complete theme, for example `theme={isDark ? webDarkTheme : webLightTheme}`. Changing `mode` alone cannot supply a palette. Choose one setup.
   - Mount [FluentDocumentProvider](#wrap-the-app-in-fluentprovider) for a whole document or [FluentSectionProvider](#independent-sections-and-popups) for an independent client region. Both set `fluent` and manage `dark`.
   - [Reuse an existing Microsoft provider](#reuse-an-existing-fluentprovider) with `SHADCN_FLUENT_RADIUS_TOKENS` spread last into the theme. Set `className={isDark ? "fluent dark" : "fluent"}` and synchronize the portal destination.
3. Update your CSS, Tailwind variants and tests from `[data-skin="fluent"]` to `.fluent` and from `in-data-[skin=fluent]:` to `in-[.fluent]:`. Keep Nova siblings outside Fluent scopes.
4. Keep semantic values such as `--primary` and `bg-primary`. Replace reads of generated `--fluent-*` aliases with native variables. For example, change `var(--fluent-colorBrandBackground)` to `var(--colorBrandBackground)` and `var(--fluent-zIndexPopup)` to `var(--zIndexPopup, 2000)`. Preserve the [numeric defaults for all eight z-index tokens](#tokens-and-tailwind).

### Replace v0.9.0 styling attributes

Remove each attribute below and merge its class into the component’s existing `className`. Choose one class per option. A Table can combine one surface and one density.

| Component | v0.9.0 attribute | V1 class |
|---|---|---|
| Alert | `data-intent="info"` | `fluent-intent-info` |
| Alert | `data-intent="success"` | `fluent-intent-success` |
| Alert | `data-intent="warning"` | `fluent-intent-warning` |
| Alert | `data-intent="error"` | `fluent-intent-error` |
| Card | `data-appearance="filled-alternative"` | `fluent-card-filled-alternative` |
| Card | `data-appearance="outline"` | `fluent-card-outline` |
| Card | `data-appearance="subtle"` | `fluent-card-subtle` |
| Single-line control | `data-appearance="underline"` | `fluent-field-underline` |
| Control or group | `data-appearance="filled-lighter"` | `fluent-field-filled-lighter` |
| Control or group | `data-appearance="filled-darker"` | `fluent-field-filled-darker` |
| Table | `data-appearance="card"` | `fluent-table-card` |
| Table | `data-size="small"` | `fluent-table-small` |
| Table | `data-size="extra-small"` | `fluent-table-extra-small` |
| Table | `data-size="medium"` | Omit the density class |

Omit modifiers for a filled Card, an outlined field or a flat Table. An Alert without an intent is neutral unless destructive. Use `fluent-intent-info` to override a destructive Alert explicitly. Put field classes on `Input`, `Textarea`, `InputGroup`, `ComboboxInput`, `NativeSelect` or `SelectTrigger`. Use the group for compound fields. Underline applies only to single-line fields.

```diff
-<Card size="sm" data-appearance="outline" className="relative">
+<Card size="sm" className="relative fluent-card-outline">
   <CardContent>{summary}</CardContent>
 </Card>
-<Table data-appearance="card" data-size="small">
+<Table className="fluent-table-card fluent-table-small">
   <TableBody>{rows}</TableBody>
 </Table>
```

**Replace `data-size` only where you set Table density.** Keep Nova’s `size` and `variant` props, generated `data-size`, `data-variant` and `data-slot`, and state such as `data-state="selected"`, `aria-selected`, `aria-invalid`, `checked` and `disabled`. Keep `data-card-selection` on the native checkbox and `data-token-boundary` on local token overrides.

If your own wrappers accept `skin`, `intent` or `appearance` props, update how they choose the provider or class. Select from complete literals, for example `className={failed ? "fluent-intent-error" : "fluent-intent-success"}`. If you copied a Toast example, replace `data-demo-appearance="inverted"` or `demo-toast-inverted` with `className="fluent-toast-inverted"` on `Toast`. For the single-toast fade, replace the viewport’s `data-toast-positions` with `fluent-toast-fade` on `Toast`. Remove the old local CSS imports.

### Earlier V1 previews

The `data-typography` attribute appeared after v0.9.0. Replace it with the matching [typography class](#typography), for example `data-typography="body-1-strong"` becomes `className="fluent-type-body-1-strong"`. If you already use `fluent-*` classes, keep them and check the provider setup above. For registry previews that installed TypeScript in the styles directory, [move the providers and shared mode helper](#move-existing-registry-providers).

For custom themes, review [the 20 spacing tokens](#spacing-and-motion) before upgrading. Supply pixel lengths and remove duplicate density adjustments on mapped numeric utilities. Keep explicit values where a layout must ignore changes to Fluent density. Rebuild any [embedded section stylesheet](docs/embedded.md) with the matching scoping script so it recognizes generated sibling spacing rules.

### Verify the upgrade

Rebuild so Tailwind finds the new literals. Verify both themes, popup colors and focus, Table density, selected rows and Nova siblings. Deploy server markup, JavaScript and CSS together and keep the previous set for rollback.

## Troubleshooting and accessibility

| Symptom | Check |
|---|---|
| Controls look like Nova or have missing colors | Inspect `--colorBrandBackground` and `--primary` on the control. Check for an active provider, complete theme, one stylesheet import and matching aliases. |
| A popup uses another accent | Inspect its actual DOM parent, theme class, direction and mode. Check for duplicate Base UI dependencies and third-party body portals. |
| Incorrect dark styles or first paint | Check the inferred mode, ancestor `.dark` selectors, server preference and direction. Review the scoped build for embedded pages. |
| A panel loses its theme after another closes | Check Fluent and React prefixes separately. Verify that every ID and referenced element belongs to the intended instance. |
| A utility is missing | Use a full class literal and include the source file in Tailwind’s scan. Check that the component receives the class on the intended element. |

Test keyboard entry and return, Shift+Tab, Escape, visible focus, contrast and disabled states. Review high contrast, forced colors, reduced motion, narrow widths, zoom, long translations and both directions. Recheck form associations in copied examples. The pinned ButtonGroup demo includes a label targeting a missing `amount` ID. Supply a matching unique input ID in your own forms.

## Development and size

Use Node 22.20.0 and pnpm 10.33.4 in a source checkout. Run `pnpm dev` for the local Playground, `pnpm --dir theme report` to inspect native mappings, `pnpm build:registry` to regenerate the CSS and both items. With the registry built and Playwright Chromium installed, run `pnpm check:archive` to verify the same archive in separate offline npm and pnpm apps, including an open popup during a theme change. Run `pnpm test`, `pnpm typecheck` and the [production and consumer checks](https://github.com/apvee/shadcn-ui-fluent/blob/main/CONTRIBUTING.md) in `CONTRIBUTING.md`.

The distribution CSS budgets are below 135,000 source bytes, 110,000 minified, 17,000 gzip and 15,000 Brotli. Measure application cost separately. In the original Vite provider benchmark before the mixed-direction CSS changes, initial JavaScript plus CSS was 154,100 gzip bytes with Document. With the previous stylesheet, the same app measured 145,976 gzip bytes without Fluent and 161,067 with an existing Microsoft provider. These figures exclude fonts and lazy chunks. The net change depends on which runtime dependencies the app already ships.

## License

[Apvee source and license](https://github.com/apvee/shadcn-ui-fluent) · MIT. Keep the included Fluent UI and shadcn notices with redistributed files.
