# Fluent Design for shadcn/ui

[Playground](https://apvee.github.io/shadcn-ui-fluent/) · [Install](#install-into-an-existing-base-nova-app) · [Class reference](#class-reference) · [Tokens](#tokens-and-tailwind) · [FluentProvider](#wrap-the-app-in-fluentprovider)

Apply Fluent Design to an existing **Base Nova** app with Tailwind CSS 4. Keep your shadcn components, their props and keyboard behavior. Add `fluent` to the document root. For a section inside an existing page, use `fluent font-sans` to resolve the font inside that section. Stock components pick up the CSS automatically. Use the same theme to style the extra elements in a copied block.

```tsx
<section className="fluent font-sans bg-background p-4 text-foreground">
  <Button>Save</Button>
  <span className="fluent-type-caption-1 fluent-foreground-success">
    All changes saved
  </span>
</section>
```

The theme ships CSS. Fluent UI React is optional. The Playground and examples use the pinned Base Nova sources, Tailwind 4.3.5 and Fluent theme 9.2.3.

## Install into an existing Base Nova app

Check that `components.json` uses `"style": "base-nova"` and `"cssVariables": true` under `tailwind`. Keep the project's existing aliases and stylesheet path. Choose one delivery method.

### Install with the shadcn CLI

Choose the registry item from the path in `tailwind.css` in your `components.json`.

| Main stylesheet | Command from your app | Import written by the CLI |
|---|---|---|
| `src/index.css` or `app/globals.css` | `npx shadcn@4.24.1 add apvee/shadcn-ui-fluent/theme` | `../styles/shadcn-ui-fluent/tailwind.css` |
| `src/app/globals.css` | `npx shadcn@4.24.1 add apvee/shadcn-ui-fluent/theme-src-app` | `../../styles/shadcn-ui-fluent/tailwind.css` |

These commands read the repository’s default branch. For a build from a different revision, use a matching published ref such as `"apvee/shadcn-ui-fluent/theme#REF"` with a full commit SHA in place of `REF`. For an unpublished checkout use the [local build](#try-the-registry-locally).

1. Start with a clean working tree. Review the diff after the CLI runs. It installs ten stylesheets and three license files under `styles/shadcn-ui-fluent/`.
2. Check that the stylesheet imports the theme once, after Tailwind, animation and shadcn imports. For a different folder depth adjust the relative path.
3. Review the first `@theme inline` block. The registry merges 53 mappings and may replace custom font, color, shadow or radius aliases. Preserve unrelated declarations and the Nova `:root` and `.dark` defaults. Keep all 53 managed aliases in the first block. A new block before it can cause shadcn to duplicate the mappings on reinstall.
4. Keep local changes in app CSS. A successful CLI exit can leave old files in place. Resolve local changes explicitly before replacing managed files.

### Verify or reinstall a registry item

From the matching source checkout, point the verifier at the application directory containing `components.json`. This read-only command checks the 13 managed files, the theme import in the configured stylesheet and the 53 Tailwind mappings.

```sh
pnpm check:upgrade --app /absolute/path/to/app
```

Run it before repeating an installation of the same version and again after installing. The shadcn 4.24.1 CLI can duplicate the import if a formatter switches its double quotes to single quotes. Keep the one double-quoted import shown in the table above. If you have plain duplicate imports or a single-quoted import, review the stylesheet and run the following command to normalize just the theme import.

```sh
pnpm check:upgrade --app /absolute/path/to/app --fix-import
```

Review the diff, run the read-only check again and keep the formatter from changing the import back before reinstalling. Resolve missing, conditional or misplaced imports and alias conflicts manually. For a files-only comparison use `pnpm check:upgrade /absolute/path/to/app/styles/shadcn-ui-fluent`. That mode does not inspect the application stylesheet.

Pin the stylesheet and markup to one revision. Release root classes, component classes, portal containers, server HTML and hashed assets together. Keep the matching previous assets for open tabs until sessions expire. Restore the whole set together if a deployment fails.

### Try the registry locally

In a source checkout with Node 22.20.0 and pnpm 10.33.4, run `pnpm install --frozen-lockfile` followed by `pnpm build:registry`. Run this command from the consumer app, choosing `theme-src-app.json` instead for the nested App Router layout.

```sh
npx shadcn@4.24.1 add /absolute/path/to/checkout/dist/registry/theme.json
```

The entry file loads `fluent.generated.css`, `feedback.css`, `calendar.css`, `navigation.css`, `surfaces.css`, `table.css`, `actions.css`, `focus.css` and `fields.css` in order. Keep the single entry import.

### Manual installation from the archive

Skip this section for registry installs. Build from the matching source checkout with `pnpm build:theme` and `pnpm --dir theme pack` after installing dependencies. Install the resulting archive in your app.

```sh
pnpm add /path/to/apvee-shadcn-ui-fluent-1.0.0.tgz
```

```css
@import "tailwindcss";
@import "tw-animate-css";
@import "shadcn/tailwind.css";
@import "@apvee/shadcn-ui-fluent/tailwind.css";

@custom-variant dark (&:is(.dark *));
```

Keep the existing font imports, base rules and Nova values in `:root` and `.dark`. The package supplies its own `@theme inline` block. Remove only the local declarations it replaces. The 53 mappings comprise 32 colors, eight radii, three fonts, seven shadows and three inset shadows. For example, remove the local `--radius-lg: var(--radius)` alias and retain `--radius`. Preserve additional app aliases.

## Use the CSS in standalone mode

| Independent root | Light | Dark |
|---|---|---|
| Base Nova | `<html>` | `<html class="dark">` |
| Fluent | `<html class="fluent">` | `<html class="fluent dark">` |

These examples assume the Base Nova stylesheet applies `font-sans` to `html`. An inner scope inherits the font already computed on its parent. Apply `font-sans` to that scope to pick up `--fontFamilyBase` there. Omit it only to preserve the inherited application font.

A single theme manager can resolve the system preference and toggle `dark` independently. Remove only `fluent` to switch back to Nova. Apply the class to an ancestor of the controls. Put `dark` on the same element as `fluent` even when an outer document already uses dark mode. Tailwind’s `dark:` variant sees ancestors while the Fluent fallback palette reads the scope itself.

Use sibling subtrees under a neutral parent for independent previews. A nested element cannot cancel an ancestor’s Fluent rules by omitting the class. Popups need a destination in the active scope. Inside a shadow root or separate document, load the stylesheet and establish the scope and portal destination there too.

## Class reference

### Component modifiers

The following 13 modifiers share the stock CSS. Apply literal class names to the listed receivers. These selectors remain available without source detection. Tailwind prefixes such as `md:` do not create responsive versions of them.

| Component | Available classes | Default and placement |
|---|---|---|
| Alert | `fluent-intent-info`, `fluent-intent-success`, `fluent-intent-warning`, `fluent-intent-error` | Neutral unless destructive. Explicit info keeps even a destructive Alert neutral. Choose an appropriate live-region role. |
| Card | `fluent-card-filled-alternative`, `fluent-card-outline`, `fluent-card-subtle` | Filled. Keep the stock size prop. For a selectable Card, add `relative` on Card to contain the selection border and `data-card-selection` on its native checkbox. Omit the marker to opt out. Keep selectable Cards as siblings because ancestor Cards also see checked or disabled descendants. |
| Input, Textarea, InputGroup, ComboboxInput, NativeSelect, SelectTrigger | `fluent-field-underline`, `fluent-field-filled-lighter`, `fluent-field-filled-darker` | Outline. Use InputGroup for compound frames. ComboboxInput forwards the class to the group and NativeSelect to the wrapper. Multiline controls retain the outline instead of underline. |
| Table | `fluent-table-card`, `fluent-table-small`, `fluent-table-extra-small` | Flat and medium. Combine the card surface with one density on Table. Minimum cell content heights are 44, 34 and 24px. If parent and nested rows expand together, keep the parent trigger within two wrappers of its cell so both expansion backgrounds remain visible. |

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

### Typography

Choose one role on an appropriate semantic element. Tailwind emits the detected roles. They set font family, size, weight and line height. Explicit `font-semibold`, `font-mono` and `leading-6` can override individual properties. `text-lg` sets size and line height. `text-[40px]` changes size alone.

| Family | Classes |
|---|---|
| Body | `fluent-type-body-1`, `fluent-type-body-1-strong`, `fluent-type-body-1-stronger`, `fluent-type-body-2` |
| Caption | `fluent-type-caption-1`, `fluent-type-caption-1-strong`, `fluent-type-caption-1-stronger`, `fluent-type-caption-2`, `fluent-type-caption-2-strong` |
| Subtitle | `fluent-type-subtitle-1`, `fluent-type-subtitle-2`, `fluent-type-subtitle-2-stronger` |
| Title | `fluent-type-title-1`, `fluent-type-title-2`, `fluent-type-title-3` |
| Display | `fluent-type-large-title`, `fluent-type-display` |

### Custom and copied components

Leave reused Base Nova parts intact. Style independent elements in your own source. A custom class cannot supply missing keyboard behavior or ARIA semantics. Keep the default Nova appearance usable when the Fluent scope is removed.

| Treatment | Classes | What they control |
|---|---|---|
| Surface | `fluent-surface-inverted`, `fluent-surface-brand-subtle` | Paired background and text colors. Add layout, radius and elevation separately. |
| Foreground | `fluent-foreground-brand`, `fluent-foreground-success`, `fluent-foreground-warning`, `fluent-foreground-error`, `fluent-foreground-invalid` | Color only. Use invalid for an associated form message and error for an operation that failed. Icons can use `currentColor`. |
| Edge | `fluent-border-subtle`, `fluent-border-interactive` | Decorative border color. Add width with `border`. Test required boundaries separately with a stronger stroke such as `border-input`. |
| Status | `fluent-status-success`, `fluent-status-warning`, `fluent-status-error` | Paired surface, text and thin border. Include visible status text. |
| Actions | `fluent-link`, `fluent-interactive`, `fluent-interactive-subtle` | Link treatment, opaque control or subtle action with transparent rest. |
| Focus | `fluent-focus`, `fluent-focus-inset` | One keyboard outline per element. Use inset where an ancestor clips the outward stroke. |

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

- Choose a single value per axis before calling `cn()`. It can preserve conflicting Fluent classes. Do not rely on class order. Keep boxed status, foreground and action paint on separate elements. Avoid automatic label, menu and description selectors on the same element as competing utilities.
- Use ordinary brand, link and foreground colors on verified backgrounds, cards and popovers. Recheck contrast on muted surfaces and during row hover, expansion and selection. Use paired status colors or inherited ink with a visible cue if a state loses contrast. On inverted and highlighted panels use inherited underlined link text with a locally contrasting focus outline.
- The interactive backgrounds and border recognize `aria-current="page"`, `aria-current="location"`, `aria-selected="true"` and `aria-pressed="true"`. Keep a visible marker for current, selected or toggled items. Disabled takes priority over press, hover and persistent states. Expansion alone does not select. The app must prevent disabled activation. Use a visible label with descendant focus styling for a hidden radio.
- Tailwind detects complete class literals. Prefer `ready ? "fluent-status-success" : "fluent-status-warning"` over dynamic concatenation. For ignored sources, add an explicit `@source` path relative to the main stylesheet. Fixed colors in precompiled third-party CSS need separate handling.

## Tokens and Tailwind

Use standard utilities first. The theme maps `bg-primary` to a fill, `text-primary-foreground` to its label, `rounded-lg` to an 8px default and `shadow-md` to Fluent shadow8. The 26 numbered color families use Fluent anchors at 500 and derived OKLab mixes in supporting browsers. Keep numeric Tailwind spacing and breakpoints unchanged.

| Need | Example |
|---|---|
| Normal panel | `rounded-lg border border-border bg-card text-card-foreground shadow-md` |
| Supporting information | `text-muted-foreground` for secondary text or a stock Alert with `fluent-intent-info` |
| Decorative edge | `border in-[.fluent]:border-(color:--fluent-colorNeutralStroke2)` or `border fluent-border-subtle` |
| Provider density | `px-(--space-x-md) py-(--space-y-md)` |
| Stroke and duration | `border-(length:--stroke-thin) duration-(--duration-fast)` |
| Motion | `transition-colors ease-in-out motion-reduce:transition-none` |
| Font size only | `in-[.fluent]:text-(length:--fluent-fontSizeBase500)` |
| Secondary foreground | `text-foreground in-[.fluent]:text-(color:--fluent-colorNeutralForeground2)` |
| SVG stroke width | `in-[.fluent]:[stroke-width:var(--fluent-strokeWidthThin)]` |
| Placeholder | `in-[.fluent]:placeholder:text-(color:--fluent-colorNeutralForeground4)` |
| Extended radius | `in-[.fluent]:rounded-(--fluent-borderRadius5XLarge)` |
| Provider motion | `in-[.fluent]:duration-(--fluent-durationGentle) in-[.fluent]:ease-(--fluent-curveLinear) motion-reduce:transition-none` |
| Brand elevation | `in-[.fluent]:shadow-(--fluent-shadow8Brand)` |

Use a stock Button for a primary action, Dialog for overlays and Skeleton for a loading placeholder. Give decorative icons `aria-hidden="true"` and inherit text color with `currentColor`. Pair a native input with a visible label, use `disabled` for unavailable fields and associate visible error text through `aria-describedby` and `aria-invalid`. A hidden radio needs a visible focus indicator on its label.

The spacing axes each support `2xs`, `xs`, `sm-nudge`, `sm`, `md-nudge`, `md`, `lg`, `xl`, `2xl` and `3xl`. Stroke widths are thin and thick. Durations are fast, normal and slow. Suppress decorative animations with `motion-reduce:animate-none` and handle script-driven motion separately.

Treat properties beginning with `--nova-` as implementation details. For custom CSS, read semantic values such as `var(--primary)` or one of 467 scoped `--fluent-*` aliases such as `var(--fluent-colorBrandBackground)`. The pinned themes provide 459 web values and eight z-index reference defaults. The inline Tailwind mappings are compiler inputs. A corresponding property such as `--color-primary` may be absent from the DOM.

For custom provider input, set `--colorBrandBackground` on the active root or on a descendant marked `data-token-boundary`. The marker recomputes aliases and semantic mappings. A nested FluentProvider does this automatically. An unmarked child inherits the resolved parent values. Set hover, pressed and focus inputs separately.

## Wrap the app in FluentProvider

Use this optional setup to share Fluent Design tokens through `FluentProvider`. Reuse an existing root provider if you have one. The example uses React, React DOM, Base UI (`@base-ui/react` 1.9.0) and the main stylesheet configured above. Add Fluent UI React if needed. [Fluent UI React setup](https://fluent2.microsoft.design/get-started/develop/)

```sh
pnpm add @fluentui/react-components@9.75.3
```

For server rendering, follow the [Next.js example](#server-rendering-with-nextjs-app-router) below.

For a client-rendered app such as Vite, save the [portal helper](#keep-overlays-in-the-provider) below alongside your existing `App.tsx`. At the React entry point, wrap `App` and pass `webLightTheme` or `webDarkTheme` through the `theme` prop. Put `fluent` on the provider to activate the shadcn overrides. Apply `dark` to that same element for dark mode. The `mode` prop keeps the Fluent tokens and Tailwind’s `dark:` utilities in sync.

```tsx
// src/main.tsx
import { FluentProvider, webDarkTheme, webLightTheme } from "@fluentui/react-components"
import type { PropsWithChildren } from "react"
import { createRoot } from "react-dom/client"
import App from "./App"
import { PortalBoundary } from "./PortalBoundary"
import "./index.css"

type Mode = "light" | "dark"

function FluentApp({ mode, children }: PropsWithChildren<{ mode: Mode }>) {
  const isDark = mode === "dark"

  return (
    <FluentProvider
      theme={isDark ? webDarkTheme : webLightTheme}
      className={isDark ? "fluent dark" : "fluent"}
    >
      <div className="min-h-screen bg-background font-sans text-foreground">
        <PortalBoundary>{children}</PortalBoundary>
      </div>
    </FluentProvider>
  )
}

createRoot(document.getElementById("root")!).render(
  <FluentApp mode="light">
    <App />
  </FluentApp>
)
```

Pass `mode="dark"` for a fixed dark theme, or pass your app’s current setting to update both layers when the user switches modes.

### Pass a custom Fluent theme

Pass your existing Fluent `Theme` object through `theme`. To customize a web theme, start from the matching light or dark theme and override the tokens you need. For example, compute the following object inside `FluentApp` and pass `theme={theme}`.

```tsx
const theme = {
  ...(isDark ? webDarkTheme : webLightTheme),
  colorBrandBackground: "#7c318a",
  colorBrandBackgroundHover: "#692975",
  colorBrandBackgroundPressed: "#52205c",
  colorCompoundBrandStroke: isDark ? "#bd83c7" : "#7c318a",
}
```

`FluentProvider` exposes the theme as CSS variables on its DOM element. The package resolves its aliases from these variables, so primary buttons use the same resting, hover and pressed colors. The `colorCompoundBrandStroke` token controls focus rings that use `--ring`. Sidebar menu buttons and chart surfaces use `colorStrokeFocus2` for their keyboard focus outlines. The built-in Fluent values serve as fallbacks for tokens the provider does not supply. [Fluent UI token architecture](https://github.com/microsoft/fluentui/blob/60f9a22bc6e4d8428bd107f470a8a0487612c14f/docs/architecture/design-tokens.md)

### Keep overlays in the provider

Menus, selects, dialogs and tooltips can render outside the DOM subtree where they were declared. For each popup to inherit the active Fluent values, its portal destination must be inside both the `FluentProvider` and the `.fluent` scope.

The client-rendered example above wraps `App` with the following helper for existing shadcn Base Nova components. Save it in `src/PortalBoundary.tsx`. It uses Base UI to give nested portals a destination inside the provider.

```tsx
// src/PortalBoundary.tsx
import { Popover } from "@base-ui/react/popover"
import { useState, type PropsWithChildren } from "react"

export function PortalBoundary({ children }: PropsWithChildren) {
  const [container, setContainer] = useState<HTMLDivElement | null>(null)

  return (
    <div ref={setContainer}>
      <Popover.Root open={false}>
        <Popover.Portal container={container} keepMounted>
          {children}
        </Popover.Portal>
      </Popover.Root>
    </div>
  )
}
```

For a nested provider with its own tokens, place another `PortalBoundary` inside that provider around the triggers. Keep the destination mounted when the theme changes. When you own a Base UI portal directly, pass an element inside the provider to its `container` prop. Other portal implementations need their own destination setting. A portal mounted at `document.body` outside a scoped provider can lose that provider’s values.

### Server rendering with Next.js App Router

Keep page content and triggers in the server HTML. `PortalBoundary` mounts its children in the browser, so wrapping the entire page leaves that subtree empty until hydration. Render a client provider around the normal page children and place the helper around just the dialog content. The trigger stays in the same `Dialog` and the popup inherits the provider’s tokens.

```tsx
// src/ProjectDialog.tsx
"use client"

import {
  Dialog, DialogContent, DialogDescription, DialogTitle, DialogTrigger,
} from "@/components/ui/dialog"
import { PortalBoundary } from "./PortalBoundary"

export function ProjectDialog() {
  return (
    <Dialog>
      <DialogTrigger>Open project</DialogTrigger>
      <PortalBoundary>
        <DialogContent>
          <DialogTitle>Project</DialogTitle>
          <DialogDescription>Review project details.</DialogDescription>
        </DialogContent>
      </PortalBoundary>
    </Dialog>
  )
}
```

Render `<ProjectDialog />` next to the page content inside the active Fluent scope. With JavaScript disabled, the heading and trigger should still appear. With JavaScript enabled, open the dialog and press Escape to return focus to the trigger.

This helper creates its own Base UI Popover root. Keep a Popover trigger and its content under the same root. For a server-rendered Popover trigger, use the public Base UI portal’s `container` prop directly when composing the popup. For a standalone full-page theme on `<html>` with no scoped provider, the default body portal already inherits the skin.

## License

[Apvee source and license](https://github.com/apvee/shadcn-ui-fluent) · MIT. Keep the included Fluent UI and shadcn notices with redistributed files.
