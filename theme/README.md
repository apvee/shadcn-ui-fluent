# Fluent Design for shadcn/ui

[Playground](https://apvee.github.io/shadcn-ui-fluent/) · [Install](#install-into-an-existing-base-nova-app) · [Class reference](#class-reference) · [Tokens](#tokens-and-tailwind) · [Architecture](#theme-generation-architecture) · [FluentProvider](#wrap-the-app-in-fluentprovider)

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
| `src/index.css` or `app/globals.css` | `npx shadcn@4.24.1 add apvee/shadcn-ui-fluent/theme` | `@import "../styles/shadcn-ui-fluent/tailwind.css";` |
| `src/app/globals.css` | `npx shadcn@4.24.1 add apvee/shadcn-ui-fluent/theme-src-app` | `@import "../../styles/shadcn-ui-fluent/tailwind.css";` |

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

Put `fluent` on an ancestor. For a section use `className="fluent font-sans"` and add `dark` there for dark mode. The scope and mode are separate from the 47 visual classes below.

| Starting point | What to do | What reaches the build |
|---|---|---|
| A stock Base Nova control, including one in a copied block | Keep its markup, slots, props and state. Use its normal API first. | Scoped overrides plus all 13 [component modifiers](#component-modifiers) |
| Text in your own markup | Pick one of the 17 [typography roles](#typography) for the element. | Detected Tailwind utilities |
| A copied or custom element with no matching stock part | Use standard Tailwind for layout and add one or more compatible [custom utilities](#custom-and-copied-components). | Only detected utilities from the 17 listed below |

Keep class names literal in scanned files. Choose one value per visual axis before calling `cn()`. It may keep two conflicting Fluent classes, and class order cannot reliably resolve them.

For example, keep a copied `Button` intact. Put a status class on its adjacent message. For an independent native action, add the interactive and focus classes to the button itself. Never invent shadcn slots to obtain styling.

### Layout and responsive classes

The application owns the layout of a copied block. Keep the Base Nova component source intact. Set field orientation on `Field`, shared columns on the parent and responsive widths on the element being sized. Fluent supplies the visual treatment, including typography, so text may wrap differently across themes. The theme leaves the Tailwind spacing scale, container sizes and breakpoints intact.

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
- **Actions.** Dialog and AlertDialog footers allow stock text buttons to grow for translated labels. Add `md:h-12` to increase the height on wider screens. For a smaller button, also set the minimum, for example `md:h-7 md:min-h-7`. Keep enough room for every translation.
- **Alerts.** Use `AlertAction` for a button or badge. Fluent reserves a column for the action and lets long labels wrap. For a group of actions, use a wrapping container inside `AlertDescription`.
- **Overlays.** Use `w-40 md:min-w-80` on a context menu for a wider desktop minimum. For a right Sheet use `data-[side=right]:md:w-96`. A fixed minimum such as `min-w-md` can exceed a mobile viewport. Prefer a responsive maximum such as `sm:max-w-md` on DialogContent.
- **Tables.** Set row height on `TableRow` and cell padding on `TableCell`. In compact tables, add `md:h-12` on a header, `md:py-3` on a cell or `md:h-11` on a sort button. The compact defaults still apply below the breakpoint. Checkbox targets stay inside their cell.

### Component modifiers

Apply the literal name through `className` on the receiving component. For fields, use the control or painted group listed below. The outer `Field` wrapper only arranges the label and content. Tailwind prefixes such as `md:` apply to utilities, not these fixed selectors.

| Receiver | Class | When to use it |
|---|---|---|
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
| Table | `fluent-table-small` | Compact rows with 34 px minimum content height |
| Table | `fluent-table-extra-small` | Dense rows with 24 px minimum content height, 12/16 px text and no row separators |

- **Alert** defaults to neutral unless destructive. Choose the announcement role according to urgency. A color change does not change semantics.
- **Card** defaults to filled. Keep the stock size prop. For link feedback, make the Card a direct child of an anchor with `href`. For selection, add `relative` on Card and `data-card-selection` on its native checkbox. The marker is presence-based. Remove it to opt out. Keep selectable Cards as siblings because an ancestor Card sees descendant state.
- **Fields** default to outline. Place the class on Input, Textarea, InputGroup, ComboboxInput, NativeSelect or SelectTrigger. Use InputGroup for compound frames. ComboboxInput forwards the class to the group and NativeSelect to the wrapper. Both filled variants hide the resting stroke outside forced colors. Multiline fields keep the outline if given underline.
- **Table** defaults to flat and medium, with 44 px minimum content height. Combine the card surface with one density on Table. For simultaneous parent and child expansion keep the parent trigger within two wrappers of its cell.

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

Use separate Cards for navigation and selection. Here `reportId` is a unique input ID.

```tsx
<>
  <a href="/reports" className="block rounded-xl fluent-focus">
    <Card className="fluent-card-subtle">
      <CardContent>Open reports</CardContent>
    </Card>
  </a>
  <Card className="relative fluent-card-outline">
    <CardContent>
      <input id={reportId} type="checkbox" data-card-selection />
      <label htmlFor={reportId}>Include weekly report</label>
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

## Theme generation architecture

The project ships CSS. The application builds its own Tailwind output. No generator runs in the browser.

```text
@fluentui/react-theme 9.2.3
  ├─ tokens + web themes → fluent-tokens.ts → token manifest ─┐
  └─ typographyStyles ────────────────────────────────────────┤
tailwind.ts → semantic roles, palette and inline mappings ────┤
                                                            ▼
                                                   generate-theme.ts
                                                            │
                           467 aliases + 17 text utilities  ▼
                                                 fluent.generated.css
                                                            │
8 authored stylesheets → stock overrides + 13 modifiers ─────┤
                         + 17 custom utilities              ▼
                                                      tailwind.css
                                                        ├─ package export
                                                        └─ shadcn registry
                                                            ↓
                                application CSS + scanned JSX → Tailwind 4
```

1. **Resolve tokens.** `theme/scripts/fluent-tokens.ts` checks the pinned provider references against both web themes. It combines 459 web values with eight z-index defaults. For non-accent tokens, constant fallbacks are inlined and identical mode-dependent pairs share storage. Accent inputs keep distinct fallbacks so a palette change can vary them independently.
2. **Compile the scope.** `theme/scripts/tailwind.ts` defines semantic roles, private overrides, radii, shadows and the numbered palette. `theme/scripts/generate-theme.ts` writes `theme/css/fluent.generated.css`. The light defaults live on `.fluent` and dark differences on `.fluent.dark`. The generator resolves aliases again at nested providers and explicit token boundaries.
3. **Apply the component rules.** The eight authored files follow the generated sheet in `theme/css/tailwind.css`. Existing shadcn slots and state selectors receive the scoped styles. Stock modifiers stay in the CSS even when absent from JSX. The 17 typography roles and 17 custom treatments use Tailwind `@utility` and depend on source detection.
4. **Distribute one CSS graph.** The package exports `@apvee/shadcn-ui-fluent/tailwind.css`. In the source repository, `scripts/generate.mjs` follows the same imports to create `registry.json`. The CLI installs the CSS and merges `themeAliases` into the app. Both registry items share the same files and differ in the relative import path. Choose one delivery method.

The authored CSS scopes visual changes to Fluent. Defaults in the components layer yield to application utilities. Narrow exceptions handle internal geometry such as switch travel, the space for a close icon, keyboard focus, RTL indicators and compact table density. The generator includes `@source inline("fluent")` so a root supplied at runtime gets the same layout safeguards as one in scanned JSX. The `@utility fluent` rules target stock descendants through `&:where(.fluent) :where(...)`. The first guard requires the literal scope, and the second keeps specificity low. Tailwind orders these logical sizes after stock dimensions and before responsive variants. Optional `fluent-*` utilities still require source detection. See [layout and responsive classes](#layout-and-responsive-classes) for composition examples.

For example, `bg-primary` uses the inline `--color-primary` mapping, which resolves to `--primary` in the active scope. That role reads `--fluent-colorBrandBackground`. A provider can supply `--colorBrandBackground`, otherwise the light or dark fallback applies. The stock Button and a copied element using `bg-primary` can therefore follow the same accent.

To inspect the inputs in a source checkout, run `pnpm --dir theme report`. Run `pnpm build:registry` to regenerate the theme and build and verify both registry items. Follow it with `pnpm check:archive` to pack the theme and verify the archive with npm and pnpm. The source checkout’s `CONTRIBUTING.md` lists the editable files and the consumer, regression and size checks. Keep generated files synchronized with their sources.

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
