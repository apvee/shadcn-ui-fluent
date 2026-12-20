# Embedded sections in a shared page

Use `FluentSectionProvider` for client-rendered widgets when the host owns the page. A separate CSS build keeps Tailwind Preflight, utilities and Fluent styles inside the section and its dedicated portal. This example requires browser support for CSS `@scope` with scope limits and a host that can coordinate stylesheet precedence.

For a single application that owns the document, use the [document provider](../README.md#wrap-the-app-in-fluentprovider). For a comparison of portal destinations, see [Runtime ownership](architecture.md#runtime-ownership).

## Coordinate with the host

- Use one shared section stylesheet covering the utilities used by all participating widgets. Every `[data-apvee-section]` root matches this stylesheet, including portal destinations under the document body. Different prefixes for animations cannot distinguish different CSS builds targeting the same roots.
- Declare the host layer before the section stylesheet loads. Put competing page rules inside that layer or narrow them to native host elements. Unlayered styles such as `button { background: gold }` and `.flex { display: inline-block }` can override Tailwind inside the widget even if loaded first. Check third-party resets, global dark variants, document font size, inherited properties and stacking contexts.
- Reserve a build namespace for the sheet and separate, stable root prefixes for each mounted React tree. Avoid shipping a second unscoped copy of the widget CSS or loading Nova defaults globally from the widget.
- Share a single Keyborg module across bundles. For example, configure each build to import it from the same host-provided URL and verify the emitted imports. With separate copies of Keyborg 3.498.0, disposing one root can stop Fluent from tracking keyboard focus in another. React and Fluent ID prefixes cannot prevent this. After each disposal, click outside the remaining widget and tab back in. Check the focus indicator as well as the active element.
- Coordinate modal dialogs across independent roots. Allow only one open modal on the page. Request closure, wait for the dialog to leave the DOM and confirm focus has returned before opening the next one. Keep both roots mounted during the handoff.
- Two independently bundled dialogs can both have an `aria-hidden` ancestor even while the newer one holds focus. Removing the older root can expose the host while the other dialog is still open. After accidental overlap, close both dialogs newest first and verify keyboard access, scrolling and host visibility before reopening. The provider does not arbitrate between applications.
- Check keyboard navigation, scroll locking and application-specific modal behavior in the target host. A modal may temporarily affect interaction with the surrounding document. The browser fixture simulates a shared page. It does not run a SharePoint workbench.

```css
/* Host stylesheet, before the section asset */
@layer host {
  button { font-family: Georgia, serif; }
  .flex { display: inline-block; }
}
```

## Build the stylesheet

Outside forced colors mode, the theme sets `color-scheme` on the section and its portal so native controls can follow a different mode from the host. Leave the host document’s scheme to the host.

Point `tailwind.css` in `components.json` to a dedicated Tailwind 4 entry next to the application's `src` directory. Scan every folder containing widget markup, including the Base Nova components and installed providers. Keep the scope-aware dark variant so light sections and their popups remain light under a dark host.

```css
@import "tailwindcss" source(none);
@import "tw-animate-css";
@import "shadcn/tailwind.css";

@source "./src";
@custom-variant dark (&:is(:scope.dark *));

/* Keep the Base Nova @theme inline aliases here. */

@layer base {
  * { @apply border-border outline-ring/50; }
}
```

Keep your Base Nova `@theme inline` block in this entry, including the color and radius mappings. The [Playground entry](../playground/src/index.css) shows the aliases. Leave global palettes, font imports and page rules in the host. Install the `fluent` item with the [shadcn CLI](../README.md). It adds the provider files under your components alias and writes the theme rules into the configured CSS entry.

Compile this entry with Tailwind and run [the build script](../scripts/scope-section.mjs) on its emitted CSS before hashing or publishing assets. For a separate project, copy the script and install its build dependencies `postcss@8.5.34`, `postcss-selector-parser@7.2.1` and `lightningcss@1.33.0`. The script is a repository example. It runs on Node 22.20.0 and adds no browser dependency.

```sh
node scripts/scope-section.mjs dist/compiled.css dist/section.css sales
```

Serve only `dist/section.css`. Keep the output beside its input for relative asset URLs. Make sure your bundler does not inject the intermediate stylesheet. Choose a namespace such as `sales` beginning with an ASCII letter and containing letters, digits, underscores or hyphens.

The transform scopes selectors to each ownership root and stops at nested sections. It preserves the generated portal typography, converts root and Fluent selectors to explicit local anchors, and prefixes named layers, keyframes and registered properties. Global definitions remain registered while the stylesheet is present.

The script anchors the theme's explicit `:is(.dark *)` selectors to the section as well. It rejects nested `@scope` rules. Keep the scope limit intact to prevent styles from leaking across widgets.

Use simple keyframe identifiers such as `sales-spin`. The script rejects animation keywords such as `linear` and `infinite` as names because a shorthand may also use them for timing or repetition. Keep references in `animation`, `animation-name` or Tailwind `--animate-*` declarations. Inline styles, JavaScript references, quoted animation names, additional variable indirection and source maps are outside this example. Move imports, font registrations and other unsupported global rules to a host-managed asset. Inspect custom CSS and rerun the browser checks after changing compiler versions.

## Mount each widget

Adjust the provider import to match `aliases.components` in your `components.json`.

```tsx
import { createRoot } from "react-dom/client";
import { webLightTheme } from "@fluentui/react-components";
import { FluentSectionProvider } from "@/components/fluent/FluentSectionProvider";
import { Sales } from "./Sales";

export function mountSales(element: HTMLElement, prefix: string) {
  const root = createRoot(element, { identifierPrefix: prefix });
  root.render(
    <FluentSectionProvider idPrefix={prefix} theme={webLightTheme}>
      <Sales />
    </FluentSectionProvider>
  );
  return () => root.unmount();
}
```

Section applies shared radius overrides to the widget and its portal. Native Fluent UI controls inside the section also see those values. Keep host controls that need their original theme outside the section.

Put layout utilities on a child inside each provider. Scope selectors target descendants by default. Numeric spacing utilities retain their Tailwind values, so the host’s root font size affects dimensions expressed in rem.

Set `dir="ltr"` or `dir="rtl"` where direction changes. The section transform rewrites Tailwind’s `ltr:` and `rtl:` selector fallbacks to `:dir()` so they follow the nearest direction. Check components that use physical left and right properties. For example, the first button in a horizontal Base Nova ButtonGroup keeps its left corners rounded in RTL, even when it appears on the right.

Use a CSS-safe prefix unique to each instance, for example `sales-west-`. Within each bundle the provider and copied components need the same Base UI module graph. React's `identifierPrefix` and Fluent's `idPrefix` cover their respective generated identifiers. Choose unique literal DOM IDs separately.

## Run the repository example

From a workspace with installed dependencies and a matching Playwright Chromium binary, run the following commands. The [fixture](../scripts/fixtures/section/main.tsx) installs the local registry theme with the CLI, compiles against the Playground and loads the same production entry twice as independent modules.

```sh
pnpm --dir theme build:providers
node --test scripts/scope-section.test.mjs
node scripts/fixtures/section/build.mjs
node scripts/scope-section.mjs dist/section/compiled.css dist/section/section.css sales
node scripts/fixtures/section/browser.mjs
```

Pass `webkit` or `firefox` to the last command to select another installed browser. To test a different compatible React version, set `SECTION_REACT_ROOT` to the directory containing the matching `react` and `react-dom` packages before rebuilding the fixture. The browser check measures host styles, nested light and dark utilities, Button, ButtonGroup, Spinner and FieldError styles, popup placement in the dedicated destination, live theme changes, keyboard focus and cleanup in both disposal orders.

The React 18.3.1 run covers these client interactions with the stock Popover trigger. It does not exercise refs passed through Button or Input, server rendering or the complete catalog. See [React 18.3.1 and refs](../README.md#react-1831-and-refs) before choosing compositions that depend on those refs.
