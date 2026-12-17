# Fluent Design for shadcn/ui

**[Open Fluent Playground](https://apvee.github.io/shadcn-ui-fluent/)** · [Changelog](CHANGELOG.md) · [Releases](https://github.com/apvee/shadcn-ui-fluent/releases)

Apply Fluent Design colors, typography, radii, shadows and interaction states to an existing **shadcn/ui Base Nova** app with Tailwind CSS 4. Keep your components and switch the theme with `data-skin="fluent"`. A [FluentProvider](#wrap-the-app-in-fluentprovider) can supply your own Fluent tokens. [Standalone mode](#use-the-css-in-standalone-mode) uses the official web light and dark defaults.

[Installation](#install-into-an-existing-base-nova-app) · [Standalone](#use-the-css-in-standalone-mode) · [FluentProvider](#wrap-the-app-in-fluentprovider) · [Portals](#keep-overlays-in-the-provider) · [Attribute reference](#theme-attribute-reference) · [Upgrade from 0.9.0](#upgrade-from-090-to-100) · [Verified configurations](#verified-configurations) · [Migration from 0.5.0](#migrating-from-050)

## Install into an existing Base Nova app

Start with an existing app and its Base Nova components. Check [components.json](#keep-the-base-nova-componentsjson) first. Use `base-nova`, Tailwind 4 with CSS variables, and a class-based dark variant. Choose **one** installation method. The shadcn CLI copies the theme source into your app. The [archive](#manual-installation-from-the-archive) is an alternative if you prefer a package import or need to merge custom aliases by hand.

### Install with the shadcn CLI

Check the `tailwind.css` path in `components.json`. For `src/index.css` or `app/globals.css`, run the following command from your app directory.

```sh
npx shadcn@4.24.1 add apvee/shadcn-ui-fluent/theme
```

For `src/app/globals.css`, use this command instead. It adjusts the relative import for the extra directory level (`../../styles/shadcn-ui-fluent/tailwind.css` instead of `../styles/shadcn-ui-fluent/tailwind.css`).

```sh
npx shadcn@4.24.1 add apvee/shadcn-ui-fluent/theme-src-app
```

These commands use the default branch of the [GitHub registry](https://ui.shadcn.com/docs/registry/github). For reproducible installs, append `#REF` to the item name and replace `REF` with a release tag or full commit SHA. Use `npx shadcn@4.24.1 add "apvee/shadcn-ui-fluent/theme#REF"` with the ref that matches the documentation you are reading. Add `--dry-run` to preview changes. To test local changes, [try the registry locally](#try-the-registry-locally).

**Start with a clean working tree.** Review the actual Git diff after installation. CLI 4.24.1 can show a `.theme` rule in its preview even though the install updates the first `@theme inline` block. The [registry](registry.json) uses `cssVars.theme` to add or replace 53 aliases in total. Matching color, radius, shadow and font declarations, including a custom `--font-sans`, can be overwritten. These mappings also determine the fallbacks outside Fluent. Keep unrelated aliases and your Nova values in `:root` and `.dark`. Check for duplicate declarations in later blocks that might override the mappings.

The CLI copies ten stylesheets, the MIT license and two third-party notices into `styles/shadcn-ui-fluent/` and adds one relative import. Check that the import resolves from your main stylesheet. For another directory depth, adjust the relative path or use the archive. Keep the aliases the CLI installed. No extra preset, theme npm package, Playground code or component replacement is required.

Activate the theme on the app root, for example `<html data-skin="fluent">` or `<html data-skin="fluent" class="dark">`. With a provider, follow the [React setup and portal instructions](#wrap-the-app-in-fluentprovider). Remove the attribute to return to Nova.

For an update, repeat the command, changing the ref if you pinned one. Review any conflicts in copied files before accepting replacements. Keep your own overrides in a separate stylesheet and recheck the alias diff on every update. Avoid blanket `--overwrite`.

### Upgrade from 0.9.0 to 1.0.0

**The 1.0.0 candidate is unreleased.** Use a local build from the matching source checkout. The default GitHub branch and previously published archives may contain different CSS.

**Registry installs.** In three non-interactive upgrades from 0.9.0, shadcn CLI 4.24.1 returned exit code 0 with `add -y` and closed stdin while leaving all ten stylesheets at 0.9.0. The entry file `tailwind.css` also changed because the import order changed. Check every managed file.

1. Save your changes and compare the installed files with the original 0.9.0 files. Move custom rules into an app stylesheet loaded after the theme. Back up your main Tailwind stylesheet too.
2. Run `pnpm build:registry` in the matching source checkout with workspace dependencies installed. From your app, run `npx shadcn@4.24.1 add /absolute/path/to/checkout/dist/registry/theme.json` for `src/index.css` or `app/globals.css`. For `src/app/globals.css`, use `theme-src-app.json` instead. Resolve each conflict interactively. Only use `--overwrite` after confirming the managed files contain no customizations you need to keep.
3. Compare all 13 managed files (ten stylesheets and three license files) with the matching checkout. Run this read-only check from the checkout root.

```sh
pnpm check:upgrade /absolute/path/to/styles/shadcn-ui-fluent
```

Alternatively, run the script from any directory. It lives in the source checkout.

```sh
node /path/to/checkout/scripts/check-upgrade.mjs /path/to/styles/shadcn-ui-fluent
```

Review missing or different files individually, resolve the conflicts and rerun the check. Inspect the app stylesheet separately. Keep one working relative import, review the first `@theme inline` block and check for later duplicate aliases.

**Archive installs.** Replace the 0.9.0 dependency with the [local 1.0.0 archive](#manual-installation-from-the-archive), refresh the app lockfile and keep the existing `@apvee/shadcn-ui-fluent/tailwind.css` import. The registry file check applies only to copied files.

**Both methods.** The 53 inline aliases and 467 public `--fluent-*` aliases are unchanged. Keep your own aliases and Nova defaults. Private fallback names may change, including the numeric `--nova-f-*` identifiers in this build. Use public Fluent aliases or provider tokens in custom CSS.

Rebuild the app and check [table density](#table-density-and-states), especially headers with sorting and checkboxes. Verify [Tabs and Sidebar selection](#selection-and-keyboard-focus) and open a dialog under a custom accent. Its [portal](#keep-overlays-in-the-provider) should inherit the same tokens as the trigger. Press Escape and check that focus returns. For [server rendering](#server-rendering-with-nextjs-app-router), confirm that the page and trigger appear before hydration. The 17 [typography roles](#typography) are optional.

### Updating the split stylesheets

The v0.8.0 release uses the earlier five-file layout. Follow these steps when upgrading a registry installation to the ten-file layout in this checkout. Archive users can replace the package and keep the same CSS import.

Keep a single import of `tailwind.css`. The registry CLI can keep the previous entry file when it encounters a conflict. After updating, check that the installed entry imports `fluent.generated.css`, `feedback.css`, `surfaces.css`, `navigation.css`, `calendar.css`, `actions.css`, `focus.css`, `fields.css` and `table.css` in that order.

If the old entry remains, merge the new import list into it. Move any local changes from `alerts.css` and `refinements.css` into an application stylesheet loaded after the theme. Remove direct imports of those two files, then delete the unused copies after checking your diff. The new package and registry omit both files.

### Try the registry locally

In this checkout, use Node 22.20.0 and pnpm 10.33.4 to build both standalone items.

```sh
pnpm install --frozen-lockfile
pnpm build:registry
pnpm test:registry
```

The build checks both JSON items against the manifest and the current CSS and licenses. Run `pnpm check:registry` to verify an existing build without rewriting it. Rebuild after any change to the distributed files.

Then run the following command **from your app**, substituting the absolute path and the appropriate item filename (`theme.json` or `theme-src-app.json`).

```sh
npx shadcn@4.24.1 add /absolute/path/to/checkout/dist/registry/theme.json
```

### Upgrading from v0.7.0

If you installed via the CLI, back up any changes in `styles/base-nova-fluent/`. Run the new command and keep only the import from `styles/shadcn-ui-fluent/`. Review the alias changes, move any local overrides into a separate stylesheet and remove the old folder once you have checked the result.

For an archive installation, replace the previous package with the archive for your target release and change your import to `@apvee/shadcn-ui-fluent/tailwind.css`.

### Keep the Base Nova `components.json`

Keep your current Base Nova configuration. A JSON preset is only relevant to a separate project initialization workflow using `shadcn init --preset`.

This example is for a Vite app. In your app, keep your existing stylesheet path and aliases.

```json
{
  "$schema": "https://ui.shadcn.com/schema.json",
  "style": "base-nova",
  "rsc": false,
  "tsx": true,
  "tailwind": {
    "config": "",
    "css": "src/index.css",
    "baseColor": "neutral",
    "cssVariables": true,
    "prefix": ""
  },
  "iconLibrary": "lucide",
  "rtl": false,
  "aliases": {
    "components": "@/components",
    "utils": "@/lib/utils",
    "ui": "@/components/ui",
    "lib": "@/lib",
    "hooks": "@/hooks"
  },
  "menuColor": "default",
  "menuAccent": "subtle",
  "registries": {}
}
```

## Manual installation from the archive

Skip this section if you installed the registry item. Download the matching theme archive from [Releases](https://github.com/apvee/shadcn-ui-fluent/releases). To try unreleased changes, build the archive from the workspace root. The Playground always uses the local workspace package.

```sh
pnpm install --frozen-lockfile
pnpm build:theme
pnpm --dir theme pack
```

In your app, install the resulting archive. Replace `VERSION` with the version in the filename. When updating, change the dependency to the new archive and review the aliases again.

```sh
pnpm add /path/to/apvee-shadcn-ui-fluent-VERSION.tgz
```

### Override the shadcn theme

In the app’s main Tailwind stylesheet, add the theme import after the existing Tailwind, animation and shadcn imports. Keep any existing font imports, app-specific utilities and base rules.

```css
/* src/index.css or app/globals.css */
@import "tailwindcss";
@import "tw-animate-css";
@import "shadcn/tailwind.css";
@import "@apvee/shadcn-ui-fluent/tailwind.css";

@custom-variant dark (&:is(.dark *));

/* Keep the project's existing Nova :root and .dark token blocks here. */
/* Keep the project's existing @layer base rules here. */
```

The package supplies its own `@theme inline` mappings. In the app’s existing `@theme inline` block, remove the declarations that the package already supplies. Keep any additional aliases that belong to your app. If the remaining block is empty, remove it.

| Existing Tailwind aliases to replace | Examples supplied by the package |
|---|---|
| shadcn semantic colors | `--color-background`, `--color-primary`, `--color-card`, `--color-input`, `--color-ring`, chart and sidebar colors |
| Radius scale | `--radius-xs` through `--radius-4xl` |
| Font aliases | `--font-sans`, `--font-heading`, `--font-mono` |
| Shadow scale | `--shadow-2xs` through `--shadow-2xl` and the inset shadow scale |

The generated [fluent.generated.css](theme/css/fluent.generated.css) contains all 53 inline aliases shared with the registry. Leave ordinary `@theme` defaults in the imported files. The declarations in `:root` and `.dark` serve a different purpose. They hold the app’s Nova values and remain available when Nova is selected.

Replace the original radius alias `--radius-lg: var(--radius)` in `@theme inline` with the package mapping by removing that local declaration. Keep the Nova `--radius` value in `:root`. The package then controls `rounded-lg` inside the Fluent scope and uses the Nova radius elsewhere.

For example, Tailwind’s `bg-primary` reads the shadcn variable `--primary`. In a Fluent scope, the package overrides `--primary` with Fluent’s `colorBrandBackground`, using the official light or dark fallback when no provider supplies a value. The same mapping applies to shared surfaces, text, borders, focus, charts and sidebar colors. The package also provides scoped CSS for component states such as field focus and button hover. The [generated token stylesheet](theme/css/fluent.generated.css) contains the mappings and all 467 `--fluent-*` token aliases.

## Use the CSS in standalone mode

For CSS-only integration, apply the theme scope to `<html>` or a section wrapper. The package uses the official Fluent web light and dark fallbacks in this mode.

| Appearance | Whole-app scope |
|---|---|
| Fluent light | `<html data-skin="fluent">` |
| Fluent dark | `<html data-skin="fluent" class="dark">` |
| Nova light | `<html>` |
| Nova dark | `<html class="dark">` |

Use one class-based `dark` variant declaration in the Tailwind entry point. For an embedded section, put the same attributes on its wrapper and add `bg-background font-sans text-foreground`. Mount overlay portals inside the wrapper.

## Wrap the app in FluentProvider

Use this optional setup to share Fluent Design tokens through `FluentProvider`. Reuse an existing root provider if you have one. The example uses React, React DOM, Base UI (`@base-ui/react` 1.9.0) and the main stylesheet configured above. Add Fluent UI React if needed. [Fluent UI React setup](https://fluent2.microsoft.design/get-started/develop/)

```sh
pnpm add @fluentui/react-components@9.75.3
```

For server rendering, follow the [Next.js example](#server-rendering-with-nextjs-app-router) below.

For a client-rendered app such as Vite, save the [portal helper](#keep-overlays-in-the-provider) below alongside your existing `App.tsx`. At the React entry point, wrap `App` and pass `webLightTheme` or `webDarkTheme` through the `theme` prop. Put `data-skin="fluent"` on the provider to activate the shadcn overrides. Apply `dark` to that same element for dark mode. The `mode` prop keeps the Fluent tokens and Tailwind’s `dark:` utilities in sync.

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
      data-skin="fluent"
      className={isDark ? "dark" : undefined}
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

Menus, selects, dialogs and tooltips can render outside the DOM subtree where they were declared. For each popup to inherit the active Fluent values, its portal destination must be inside both the `FluentProvider` and the `data-skin="fluent"` scope.

The client-only example above wraps `App` with the following helper for existing shadcn Base Nova components. Save it in `src/PortalBoundary.tsx`. It uses Base UI to give nested portals a destination inside the provider.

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

## Theme attribute reference

These examples use the standard Base Nova exports from `@/components/ui/`. Import the named components from the matching files (`alert`, `card`, `input`, `input-group`, `textarea`, `combobox`, `select`, `native-select`, `table` and `progress`). Each TSX fragment goes inside a component’s return value. Keep the original slots and component props.

| Attribute | Set it on | Purpose |
|---|---|---|
| [`data-skin`](#theme-scope-and-token-boundaries) | App or section root | Opt into Fluent |
| [`data-typography`](#typography) | Text element | Apply one Fluent text role |
| [`data-token-boundary`](#theme-scope-and-token-boundaries) | Descendant that defines local Fluent variables | Recompute aliases |
| [`data-intent`](#alert) | `Alert` | Status colors |
| `data-appearance` | [Card](#card), [fields](#form-fields), [Table](#table-density-and-states) | Choose a surface for this component |
| [`data-card-selection`](#card) | Native checkbox inside `Card` | Reflect selection and disabled state |
| `data-size` | [Table](#table-density-and-states) or [Card](#card) | Set table density directly. Card emits its own size from the `size` prop |
| [`data-state`](#table-density-and-states) | Body `TableRow` | Reflect row selection |
| [`data-indeterminate`](#progress) | Generated by Base UI on `Progress` | Use `value={null}` |

Values are case-sensitive. Omit an optional attribute to use the component default. For presence selectors (`data-token-boundary`, `data-card-selection`), even `"false"` counts as present. Use `undefined` to remove them. Only the Fluent scope adds the appearances below. Standard Nova props, native states and existing shadcn styles still work in Nova, including its selected table rows. Light and dark use the same markup with different token values.

### Typography

Use `data-typography` on a text element inside the Fluent scope to apply a [Fluent UI React v9 text style](https://storybooks.fluentui.dev/react/?path=/docs/components-text--docs). Choose the HTML tag for document structure and the role for its appearance. The attribute sets the base font family, size, line height and weight. Headings and paragraphs without it keep their existing styles.

```tsx
<section data-skin="fluent">
  <h2 data-typography="large-title">Project settings</h2>
  <p data-typography="body-2">Manage access to this project.</p>
  <span data-typography="caption-1" className="font-semibold">Last updated today</span>
</section>
```

Compare all 17 optional roles in the Playground’s [Fluent typography](https://apvee.github.io/shadcn-ui-fluent/?component=typography#fluent-typography) example.

The theme generates these 17 roles from Fluent’s `typographyStyles`. The table shows default web metrics in pixels. Provider tokens can change them.

| Role | Size / line height | Weight |
|---|---|---|
| `display` | 68 / 92 | 600 |
| `large-title` | 40 / 52 | 600 |
| `title-1` | 32 / 40 | 600 |
| `title-2` | 28 / 36 | 600 |
| `title-3` | 24 / 32 | 600 |
| `subtitle-1` | 20 / 28 | 600 |
| `subtitle-2`, `subtitle-2-stronger` | 16 / 22 | 600, 700 |
| `body-2` | 16 / 22 | 400 |
| `body-1`, `body-1-strong`, `body-1-stronger` | 14 / 20 | 400, 600, 700 |
| `caption-1`, `caption-1-strong`, `caption-1-stronger` | 12 / 16 | 400, 600, 700 |
| `caption-2`, `caption-2-strong` | 10 / 14 | 400, 600 |

These rules live in the components layer. Tailwind utilities on the same element can override individual properties, as in the caption above. Unknown roles add no styles. For text inside a styled control, put the role on a child span so the control keeps its own layout and state styles.

### Theme scope and token boundaries

Use `data-skin="fluent"` on an ancestor of your components. The same element carries `className="dark"` for dark fallbacks. Without this scope, Nova remains active. A different value such as `nova` inside a Fluent subtree cannot cancel ancestor selectors. Put independent themes side by side.

The theme resolves aliases at the Fluent root and again at each nested `.fui-FluentProvider`. Inside a Fluent scope, add `data-token-boundary` **only** when another element defines its own Fluent CSS variables. Without it, a child can inherit aliases computed above the override. The marker alone neither supplies values nor switches modes.

```tsx
<section data-skin="fluent" className="bg-background p-4 text-foreground">
  <div data-token-boundary="" style={{ ["--colorBrandBackground"]: "#7c318a" } as React.CSSProperties}>
    <span className="bg-primary text-primary-foreground">Local brand</span>
  </div>
</section>
```

This illustrates a single variable. For interactive controls, use the [custom theme example](#pass-a-custom-fluent-theme) so hover, pressed and focus colors follow the same accent. An overlay needs a destination inside the relevant boundary.

### Alert

Set `data-intent` on `Alert` (slot `alert`). The default is neutral `info`. With `variant="destructive"`, Nova’s `text-destructive` class changes that fallback to `error`. A recognized intent always wins, including explicit `info`. An unknown value leaves the fallback in effect.

| Value | Surface, border and direct SVG icon |
|---|---|
| `info` | Neutral |
| `success` | Fluent success |
| `warning` | Fluent warning |
| `error` | Fluent danger |

```tsx
<>
  <Alert data-intent="info" role="status"><AlertTitle>Export queued</AlertTitle></Alert>
  <Alert data-intent="success" role="status"><AlertTitle>Saved</AlertTitle></Alert>
  <Alert data-intent="warning"><AlertTitle>Low storage</AlertTitle></Alert>
  <Alert data-intent="error" variant="destructive"><AlertTitle>Upload failed</AlertTitle></Alert>
</>
```

Choose the announcement role and icon separately. Alert and the default Button both use `rounded-lg` (8 px in the standard Fluent themes). AlertDialog uses `rounded-xl` (12 px).

### Card

Set `data-appearance` on `Card` (slot `card`). With the stock classes, the default filled surface uses `colorNeutralBackground1` and `shadow4`. Unknown values fall back to filled.

| Value | At rest |
|---|---|
| Omitted | Filled |
| `filled-alternative` | `colorNeutralBackground2` and `shadow4` |
| `outline` | Transparent surface with a neutral stroke |
| `subtle` | Subtle surface without elevation |

Use the shadcn `size` prop. It emits `data-size="default"` or `data-size="sm"`. These use `rounded-xl` (12 px) and `--radius-lg` (8 px) respectively with the default Fluent tokens. The table density names below belong to Table.

```tsx
<>
  <Card><CardContent>Overview</CardContent></Card>
  <a href="#report"><Card data-appearance="filled-alternative"><CardContent>Open report</CardContent></Card></a>
  <Card id="report" data-appearance="outline" size="sm"><CardContent>Report</CardContent></Card>
  <Card data-appearance="subtle" className="relative">
    <CardContent>
      <label><input type="checkbox" data-card-selection="" defaultChecked /> Include report</label>
    </CardContent>
  </Card>
</>
```

For navigation, make the card a direct child of an anchor with `href`. For selection, use a positioned Card (`relative`) and one marked native checkbox. The CSS reads `:enabled`, `:checked` and `:disabled` on that input for all four surfaces. Checked uses the selected surface and stroke. Disabled takes priority even when checked. Without the marker an ordinary checkbox does not style the card. The label controls the click target. The marker adds no event handlers.

### Form fields

Omit `data-appearance` for Outline. An unsupported value also leaves the outline in place. `underline` gives a square, transparent field with a bottom line. `filled-lighter` uses `colorNeutralBackground1` and `filled-darker` uses `colorNeutralBackground3`. Both hide the resting stroke in normal color mode. Forced colors retain a visible stroke.

| JSX target | Painted slot | Underline | Both filled values |
|---|---|---|---|
| `Input` | `input` | Yes | Yes |
| `Textarea` | `textarea` | No | Yes |
| `InputGroup` with `InputGroupInput` | `input-group` | Yes | Yes |
| `InputGroup` with `InputGroupTextarea` | `input-group` | No | Yes |
| `ComboboxInput` | Parent `input-group` | Yes | Yes |
| `SelectTrigger` | `select-trigger` | Yes | Yes |
| `NativeSelect` | Inner `native-select` element | Yes | Yes |

```tsx
<>
  <Input aria-label="Name" data-appearance="underline" />
  <Textarea aria-label="Notes" data-appearance="filled-lighter" />
  <InputGroup data-appearance="filled-darker">
    <InputGroupInput aria-label="Account" />
    <InputGroupAddon>@</InputGroupAddon>
  </InputGroup>
  <InputGroup data-appearance="filled-lighter">
    <InputGroupTextarea aria-label="Summary" />
    <InputGroupAddon align="block-end">Visible to your team</InputGroupAddon>
  </InputGroup>
  <Combobox items={["Milan", "Rome"]}>
    <ComboboxInput aria-label="City" data-appearance="filled-darker" />
    <ComboboxContent>
      <ComboboxList>
        {(city) => <ComboboxItem key={city} value={city}>{city}</ComboboxItem>}
      </ComboboxList>
    </ComboboxContent>
  </Combobox>
  <Select defaultValue="team">
    <SelectTrigger aria-label="Scope" data-appearance="underline"><SelectValue /></SelectTrigger>
    <SelectContent><SelectGroup><SelectItem value="team">Team</SelectItem></SelectGroup></SelectContent>
  </Select>
  <NativeSelect aria-label="Language" data-appearance="filled-lighter">
    <NativeSelectOption value="en">English</NativeSelectOption>
  </NativeSelect>
</>
```

- Apply the appearance to the shared `InputGroup` frame so that addons match. An `underline` request on a textarea or a group with a direct textarea falls back to Outline.
- `ComboboxInput` forwards the attribute to its direct `input[role="combobox"]` child in slot `input-group-control`. The enclosing group reads it only when the group has **no** `data-appearance` attribute. Even an empty attribute on the group blocks this lookup. Chips, OTP slots and Questionnaire inputs share some field styling but have no appearance switch.
- Set `aria-invalid="true"` on the control for error styling. Use the actual `disabled` prop to prevent interaction. For compound controls, disable the root and any separate addon actions as appropriate. Disabled styling takes priority over validation. The appearance does not style popup options or the system’s native picker.

#### Labels, descriptions and validation

Use `FieldLabel` or `Label` for the label, `FieldDescription` for a hint and `FieldError` for a validation message. Link the control to the relevant message IDs with `aria-describedby`. The label remains neutral on error. Mark the Field with `data-disabled` to give its label the disabled color and disable the control itself separately.

The existing `orientation` prop sets `data-orientation`. Vertical fields use the Fluent medium label padding and a 2 px row gap by default. Horizontal controls keep their column spacing. Labels and `FieldLegend variant="label"` use 14/20 px regular text. Descriptions and errors use 12/16 px. The standard legend keeps its heading style.

### Table density and states

Table and Data Table use the same `Table` (slot `table`). Put both attributes on that element. `data-appearance="card"` styles its existing direct parent `table-container` with `--card`, rounded corners and `shadow4`. Keep filters and pagination outside that container. Omitted or unknown appearances leave it flat. Card’s own appearance values have no special meaning here.

| `data-size` on Table | Minimum header and body cell content height | Card radius with default tokens |
|---|---|---|
| Omitted, `medium` or unknown | 44 px | `--radius-xl` (12 px) |
| `small` | 34 px | `--radius-lg` (8 px) |
| `extra-small` | 24 px | `--radius-sm` (4 px) |

The two compact sizes have explicit selectors. Medium is the base rule. Rows grow with their contents. Medium and Small use 1 px separators. Extra small uses 12/16 px text and no separator. Headers and sort buttons follow the same density as body cells. A Base Nova checkbox still needs at least 32 px of vertical space. Additional clipping wrappers may hide the shadow.

```tsx
<Table data-appearance="card" data-size="small">
  <TableHeader><TableRow><TableHead>Report</TableHead></TableRow></TableHeader>
  <TableBody>
    <TableRow data-state="selected" aria-selected={true}>
      <TableCell>Monthly summary</TableCell>
    </TableRow>
    <TableRow><TableCell>Open invoices</TableCell></TableRow>
  </TableBody>
</Table>
```

The app owns selection. On a `TableRow` directly in `TableBody`, either `data-state="selected"` (Nova convention) or `aria-selected="true"` activates the Fluent `colorBrandBackground2` surface. Keep both in sync when using both. To clear selection, remove the state and clear the ARIA flag. A checkbox alone does not set row state or make the row clickable. For sorting, put a ghost `Button` directly in `TableHead`. Reflect sorting with `aria-sort` and the arrow, and omit `aria-sort` on unsortable headers.

### Progress

```tsx
<>
  <Progress value={null} aria-label="Connecting" />
  <Progress value={40} aria-label="Upload" />
</>
```

Base UI emits `data-indeterminate` for `value={null}`. The Fluent rules target the `progress` root and its stock track and indicator. The indicator slides, switching to a full-width pulse with reduced motion. A numeric value, including zero, is determinate. Let Base UI synchronize the DOM and accessibility state.

### Other hooks read by the theme

These hooks belong to the component markup. Use the existing props and state APIs. There is no need to copy selectors onto other elements.

| Components | Origin and behavior |
|---|---|
| Base Nova wrappers | `data-slot` identifies parts. `data-variant` and `data-size` reflect supported props, for example on Tabs, Code Block, menu items and Card. The Table density above is set by the caller. |
| Sidebar | `data-sidebar`, `data-collapsible` and `data-state` describe parts and layout. Pass `isActive` to `SidebarMenuButton` or `SidebarMenuSubButton` for `data-active`. The theme also recognizes `aria-current="page"`. |
| Fields, tabs and controls | `data-active`, `data-focus-visible`, `data-invalid` and `data-disabled` reflect interaction or validation. A shadcn `Field` wrapper can also carry `data-invalid` or `data-disabled` for its label. Set the actual control’s accessibility and disabled props separately. |
| Command, Select, Combobox and menus | `data-selected`, `data-highlighted` and `data-popup-open` track the current option or submenu. Keyboard highlighting can persist when the pointer leaves. |
| Calendar and Date Picker | `data-selected-single`, `data-range-start`, `data-range-middle` and `data-range-end` follow the date selection. |
| Toast | `data-type` follows the toast’s `type` option. The theme recognizes `info`, `success`, `warning`, `error` and `loading`. |

### Selection and keyboard focus

Tabs keep the same medium label weight (500 by default) in both states. Color and the surface or line indicator show selection without resizing the tab. Active Sidebar items use semibold (600 by default) within a stable row width.

Try Button and Input in [Interaction states](https://apvee.github.io/shadcn-ui-fluent/?#interaction-states) on the Playground’s Introduction page. Follow the links to Tabs and Sidebar to compare selection, or open Dialog and press Escape to check that focus returns to its trigger.

### Migrating from 0.5.0

Since 0.6.0, replace each variant class with the corresponding attribute when upgrading. The old classes have no aliases. Keep unrelated utilities in `className` and update any code that constructs class names dynamically.

| Removed class | Attribute | Apply to |
|---|---|---|
| `alert-info` | `data-intent="info"` | `Alert` |
| `alert-success` | `data-intent="success"` | `Alert` |
| `alert-warning` | `data-intent="warning"` | `Alert` |
| `alert-error` | `data-intent="error"` | `Alert` |
| `card-filled-alternative` | `data-appearance="filled-alternative"` | `Card` |
| `card-outline` | `data-appearance="outline"` | `Card` |
| `card-subtle` | `data-appearance="subtle"` | `Card` |
| `field-underline` | `data-appearance="underline"` | `Input`, single-line `InputGroup`, `ComboboxInput`, `SelectTrigger`, `NativeSelect` |
| `field-filled-lighter` | `data-appearance="filled-lighter"` | `Input`, `Textarea`, `InputGroup`, `ComboboxInput`, `SelectTrigger`, `NativeSelect` |
| `field-filled-darker` | `data-appearance="filled-darker"` | `Input`, `Textarea`, `InputGroup`, `ComboboxInput`, `SelectTrigger`, `NativeSelect` |

## Use the same markup in both themes

```tsx
<section className="rounded-xl border border-border bg-card p-4 text-card-foreground shadow-md">
  <h2 className="text-lg font-semibold">Project settings</h2>
  <p className="text-sm text-muted-foreground">Manage your preferences.</p>
  <button className="rounded-md bg-primary px-3 py-2 text-primary-foreground">Save</button>
</section>
```

Use ordinary Tailwind utilities. No custom merge configuration is needed. The theme changes their appearance within `[data-skin="fluent"]`. A plain button gets the utilities above. The additional interaction rules for Base Nova still depend on its markup.

| Utility or variable | Fluent source | Behavior |
|---|---|---|
| `bg-primary`, `ring-ring` | `colorBrandBackground`, `colorCompoundBrandStroke` | Follow the provider accent |
| `bg-card`, `border-border` | `colorNeutralBackground1`, `colorNeutralStroke1` | Neutral surfaces |
| `bg-destructive` | `colorStatusDangerBackground3` | Solid danger fill, independent of the red chart series |
| `text-destructive-foreground` | `colorNeutralForegroundOnBrand` | Uses the Nova primary foreground if the destructive foreground is absent |
| `bg-blue-500`, `text-blue-700`, `fill-blue-500` | Blue palette anchor | The hue stays blue even with a purple brand |
| `text-sm`, `font-semibold` | `fontSizeBase300`, `lineHeightBase300`, `fontWeightSemibold` | 14/20 px and weight 600 by default |
| `rounded-sm`, `rounded-md` | `borderRadiusMedium`, `borderRadiusLarge` | 4 and 6 px by default |
| `rounded-lg`, `rounded-xl` | `borderRadiusXLarge`, `borderRadius2XLarge` | 8 and 12 px by default |
| `shadow-md`, `inset-shadow-sm` | `shadow8`, derived inset | Inset blur scales with the thin stroke and uses the neutral key shadow color |
| `ease-in-out`, `transition` | `curveEasyEase`, `durationNormal` | Explicit numeric durations such as `duration-150` keep their literal value |
| `border-(length:--stroke-thin)`, `duration-(--duration-fast)` | `strokeWidthThin`, `durationFast` | Native Tailwind CSS variable syntax |

The radius scale from xs through 4xl is 2, 4, 6, 8, 12, 16, 24 and 24 px with the standard web themes. The `rounded-sm`, `rounded-md` and `rounded-lg` utilities use distinct Fluent tokens for small, medium and large controls. Text sizes xs through 5xl use paired Fluent sizes and line heights. Larger sizes scale Hero1000. Additional weights derive from regular and bold. Explicit leading and tracking utilities retain their relative Tailwind values. Spin, ping, pulse and bounce keep Tailwind keyframes. Use `motion-reduce:animate-none` for decorative movement.

### Component sizing

The visual reference is Fluent UI React v9 (`@fluentui/react-components` 9.75.3). The theme keeps the Nova markup, interaction model, icon set and the radius scale above. A component with no direct counterpart uses the closest matching Fluent parts.

The standard medium text Button is 32 px tall and prefers 96 px of width. Flex rows can shrink to the label. Default Select and Combobox triggers use a 250 px minimum capped by the container. Supply a width utility for a specific layout. A standard Dialog or AlertDialog can grow to 600 px and scrolls on short screens. Render portals inside the same skin and provider boundary as their triggers.

The standard Switch measures 40 × 20 px and the small Switch measures 32 × 16 px. Slider and determinate Progress use a 4 px track with `colorNeutralBackground6` and a compound brand fill. Check the contrast of both colors together when customizing a provider.

Horizontal Button Groups mirror their outer corners and shared borders in an RTL container. Set `dir="rtl"` on the group or a parent. Vertical groups keep their top and bottom corners.

Destructive buttons and badges on translucent surfaces and destructive menu items use `colorStatusDangerForeground2` at rest. Field error text and invalid borders follow Fluent Field and Input (`colorPaletteRedForeground1` and `colorPaletteRedBorder2`). Override those separately from status colors. Alert dialog padding follows the vertical and horizontal XXL tokens independently.

### Icon sizing

Nova controls the size of application icons, including SVGs supplied to Alert, Button, Toggle and menu items. With the default spacing scale, small text Buttons and Toggles use 14 px. Standard and large variants use 16 px. Icon-only Buttons use 12 px for `icon-xs` and 16 px for `icon-sm`, `icon` and `icon-lg`. When Nova supplies no size, the application or icon library sets it.

Structural glyphs follow Fluent UI React v9 where applicable. Dialog and Sheet close icons, Carousel arrows and Pagination navigation arrows use 20 px. In a table header with `aria-sort`, the theme treats the trailing SVG in the sort button as a 12 px sort arrow.

To override an action icon’s default, set a size utility on the SVG, as in `<Button><Mail className="size-5" />Send</Button>`, or set its width and height in an inline style. SVG attributes such as `width` or a library's `size` prop alone can be overridden by Nova utilities. Badge uses an important 12 px rule. The theme preserves that constraint. Custom illustrations and charts keep their own layout.

The stock breadcrumb separator mirrors a single SVG in RTL. For a custom, non-directional separator, set `style={{ scale: "none" }}` on the SVG.

### Spacing and scoped overrides

`px-3` stays at three Tailwind units, normally 12 px. To follow provider density, use `px-(--space-x-md) py-(--space-y-md)`. These read `spacingHorizontalM` and `spacingVerticalM` independently. Available steps are 2xs, xs, sm-nudge, sm, md-nudge, md, lg, xl, 2xl and 3xl. Nova defaults are in rem. Numeric spacing, breakpoints and container widths stay intact.

All 467 Fluent aliases are available as `var(--fluent-<tokenName>)` inside the Fluent boundary. The 459 web values and eight z-index defaults come from the pinned Fluent exports. Use application-level z-index values explicitly. Each nested FluentProvider refreshes inherited aliases. For custom provider variables on another descendant, add `data-token-boundary` to that element. Use sibling scopes to compare Nova and Fluent. Set the mode on the Fluent root itself. An ancestor `.dark` still matches descendant Tailwind `dark:` variants.

### External components

Compile external classes with the same Tailwind entry point. Register sources ignored by automatic detection, using paths relative to the stylesheet. Adjust this example for your dependency.

```css
@source "../node_modules/example-ui/dist";
```

In browsers supporting OKLab color mixing, all 26 numbered color families use Fluent anchors at 500. Lighter and darker steps mix the anchor with white or black in OKLab. These are derived shades, so check text contrast in context. The full palette is declared inside the scope so external CSS can read `var(--color-blue-500)` even if the build uses a single shade. Precompiled CSS with fixed values cannot inherit these mappings. Put the stylesheet inside each shadow root that renders components and keep its portal target in the same scope.

In a source checkout, run `pnpm --dir theme --silent report` from the workspace root after installing dependencies. The JSON lists the 467 provider aliases with light and dark defaults, semantic and private mappings, radii, shadows, Tailwind defaults, scoped token values and derived shades. For the 53 `@theme inline` aliases, inspect `items[].cssVars.theme` in [registry.json](registry.json) or the inline block in [fluent.generated.css](theme/css/fluent.generated.css).

## Fluent Playground

The [Playground](playground/README.md) is a Vite app that compares Nova and Fluent across the component catalog. The 68 catalog pages cover the 64 Base Nova component files, Form (a registry entry that uses Base UI directly), Data Table, Date Picker and Typography. Run these commands from the workspace root.

```sh
pnpm install --frozen-lockfile
pnpm dev
```

The [theme](theme/) and [Playground](playground/) share one pnpm lockfile. The Playground imports `@apvee/shadcn-ui-fluent/tailwind.css` through a `workspace:*` dependency. Edit the theme CSS directly. For changes to the typed token sources, run `pnpm build:theme` to refresh the generated CSS.

Run `pnpm test` to check the theme, registry installations and Playground. Run `pnpm build` to regenerate the theme and [registry manifest](registry.json), validate both items, and build the Playground. The CLI installs only files from the theme and the project license.

See [Contributing](CONTRIBUTING.md) for the update workflow, generated files and checks to run before submitting a change.

## Verified configurations

These results cover local checks of the candidate on 17 December 2026. Both consumer apps used React and React DOM 19.2.3, Tailwind CSS 4.3.5 and pnpm 11.17.0. The component baseline was Base Nova with Base UI 1.9.0. Provider examples used Fluent UI React 9.75.3.

| Configuration | Coverage and result |
|---|---|
| macOS arm64, Node 22.20.0, pnpm 10.33.4 | Workspace tests, type checking, production build with the Pages base path and both registry items passed. |
| shadcn CLI 4.24.1 | Fresh and repeated installs passed for all three documented stylesheet paths. For 0.9.0 conflicts, follow the [upgrade checks](#upgrade-from-090-to-100). |
| Vite 8.4.2 | Registry and archive, each standalone and with a provider. Type checking, production builds and popup checks at 390 and 1250 px passed, including custom branding and focus restoration. |
| Next.js 16.5.2 | Archive only. Production Turbopack build, dynamic SSR and prerendered pages passed with and without a provider. Chromium checks covered initial HTML, hydration, dialogs, menus, focus, light and dark modes and emulated forced colors. Registry paths were checked with the CLI only. |
| Chromium 148.0.7778.96 | Full Playground suite passed with Playwright 1.60.0, including keyboard focus, RTL, forced colors and six accent and mode combinations. |
| WebKit 26.4 | Targeted Playwright checks passed for typography, Nova, dark mode, provider changes, dialog focus and horizontal overflow at 320, 390 and 768 px. |
| Firefox 150.0.2 | Unverified. The browser timed out before loading the page. |

The checks did not cover Safari, physical devices, screen readers or a remote GitHub Actions run.

## Compatibility and provenance

The package targets shadcn CLI 4.24.1 and Base Nova revision `c666d3cf934de461faf5ebfb24717cf06ab3bbd5`. The standalone mappings use `@fluentui/react-theme` 9.2.3. The provider example uses Fluent UI React 9.75.3. The Playground tests React 19.2.3 and Tailwind 4.3.5. The CSS alone does not establish React compatibility for the components in your app. See the [Fluent UI](theme/LICENSE.fluentui.txt) and [shadcn](theme/LICENSE.shadcn.md) notices.

Original Apvee code is available under the [MIT License](LICENSE). Third-party notices remain with the theme and Playground.
