# shadcn/ui Fluent | Playground

[Open Fluent Playground](https://apvee.github.io/shadcn-ui-fluent/)

Compare Base Nova and [the Fluent Design theme](../README.md) in a Vite app. The gallery contains 28 compositions adapted from the official preview. The 68 catalog pages cover the 64 Base Nova component files, Form (a registry entry that uses Base UI directly), Data Table, Date Picker and Typography. The Button page compares variants, sizes and icons. Direction and Form include working examples.

## Run locally

Use Node 22.20.0 and pnpm 10.33.4. Run these commands from the workspace root.

```sh
corepack enable
pnpm install --frozen-lockfile
pnpm build:theme
pnpm dev
```

If a page stays blank and Vite reports `504 Outdated Optimize Dep`, stop the server, run `pnpm --dir playground dev --force` on the same port and reload the tab. Tests use a separate cache to preserve the running server’s dependencies.

## Compare themes

The Playground opens in Fluent Design on reload. The first visit uses light mode. Use the two radio groups in the header to switch between Nova and Fluent Design and between light and dark modes. Press Tab to reach a group and use the arrow keys to change its selection. The browser remembers the light or dark mode and accent.

- In Fluent Design mode, select **Fluent accent** on any page to compare Web blue, Teams purple and Office orange. Each choice supplies a complete Fluent UI v9 theme, including primary, hover, pressed and focus colors. Office uses the [pinned Fluent brand ramp](https://github.com/microsoft/fluentui/blob/60f9a22bc6e4d8428bd107f470a8a0487612c14f/packages/tokens/src/global/brandColors.ts) with a darker shade for light mode hover and dark mode rest to keep white labels legible. See the [Fluent UI license](LICENSE.fluentui.txt).
- Open [Fluent typography](https://apvee.github.io/shadcn-ui-fluent/?component=typography#fluent-typography) to compare the 17 optional text roles with the [documented web metrics](../README.md#typography). Choose a semantic HTML element independently of its visual role.
- In **Introduction**, open [Interaction states](https://apvee.github.io/shadcn-ui-fluent/?#interaction-states). Hover over Button, press and hold it, then use Tab to check keyboard focus on Button and Input. Follow the links to Tabs, Sidebar and Dialog to check selection and focus restoration.
- In **Introduction**, expand **Try a nested palette and dialog**, select Fluent Design and open the dialog. Edit the note and use **Change accent** to switch between purple and green while the dialog stays open. Check both primary buttons and the popup backgrounds. Use **Switch direction** inside the dialog to verify RTL while the note stays in place.
- Expand **Compare two independent roots** to open separate Teams and Teams High Contrast menus. Close the example to unmount both roots. This simulates a host with multiple web parts on React 19. It does not run SharePoint.
- In **Data Table**, enable **Card** next to the density selector. Medium uses a 4 px radius. Small and Extra small use 2 px. Only the grid sits inside the card. Changing the appearance or density preserves filtering, sorting, selection and pagination. Try the RTL example and the tables with and without checkboxes at the bottom of **Table**.

### Things to try

In **Dialog → Edit Profile**, check that **Save changes** fits on one line on desktop. Reduce the width until the actions stack and verify that each label stays inside its button. In **Chat Settings**, compare the right edges of the horizontal selects at 520 px. Spoken Language stacks when its field group becomes narrow. This example sets a minimum dialog width of 28rem in both themes. Use **Edit Profile** for mobile viewport containment. In **Field → Horizontal Fields**, check that Favorite Fruit stays inside its row.

Append these queries to the Playground URL. See the [class reference](../README.md#class-reference) for the public options.

| Page | Checks |
|---|---|
| `?component=field`, `?component=label` | Compare descriptions above and below controls, errors, disabled labels and horizontal groups. Check that [label and hint typography](../README.md#layout-and-responsive-classes) changes while field gaps stay the same. |
| `?component=alert` | Compare `info`, `success`, `warning` and `error` with the standard Destructive example. Check that the corners match a default Button. |
| `?component=button-group` | Switch between Arabic, Hebrew and English. Check the outer corners and single border between buttons. |
| `?component=slider`, `?component=questionnaire`, `?component=code-block` | Check keyboard focus with and without forced colors. |
| `?component=card` | Compare Filled, Filled alternative, Outline and Subtle. Check hover and pressed states on a linked card, toggle a checkbox and compare disabled cards. |
| `?component=input`, `?component=combobox`, `?component=select`, `?component=native-select` | Compare all four appearances. Press Tab to check keyboard focus and inspect invalid and disabled states. In Input and Textarea, try editing a read-only value. |
| `?component=textarea`, `?component=input-group` | Underline applies to single-line fields only. Try the Reset button in a textarea group. |
| `?component=table`, `?component=data-table` | Try all densities in Fluent, enable Card and select rows. Check that pagination and filters stay outside the card. |
| `?component=navigation-menu`, `?component=collapsible` | Use the arrow keys in the vertical menu. Expand the bottom corners and focus each radius input by its label. |
| `?component=message`, `?component=drawer` | Switch between Arabic, Hebrew and English. Check the message alignment and the side from which the drawer opens. |
| `?component=progress` | Compare a numeric value with `value={null}`. The pinned Nova indicator has no visible fill for an unknown total. Fluent slides the indicator or pulses it with reduced motion. |
| `/` and `?view=gallery` | Start in Introduction. Open Gallery for the full set of compositions. |
| `?component=sidebar`, `?component=toast` | Compare desktop and mobile sidebars. Try all six toast positions and the Inverted example. |

## Navigation and example source

Press **⌘ K** or **Ctrl K** to search the catalog. Spaces and hyphens are optional. Use the arrow keys to move through results, Enter to open one and Escape to clear the filter.

**On this page** lists the visible demos in page order. Use the link icon beside **View source** to share a specific example, such as `?component=alert#fluent-intents`. Keep titles unique within a page. Use the `fluent` prop on local examples that demonstrate Fluent extensions. The badge identifies the feature independently of the selected skin.

**Example** includes the selected component, imports and local declarations, without the Playground layout. Shared templates include the selected field type or sidebar layout. **Uses Playground helpers** identifies snippets with additional project imports or local styles. **Full file** shows the original TSX and highlights the selected lines. **Copy** copies the current view without line numbers. Expand the code to read it in a dialog. Escape restores the inline viewer, then returns to the example trigger.

[The Vite plugin](scripts/example-sources.ts) indexes the original TSX. [The viewer](src/source/SourceViewer.tsx) loads the selected file on demand. Keep static titles unique within a file and define examples as top-level functions. Standalone previews and Gallery cards should have one exported function.

## Component API Reference

Use the **API Reference** link above the examples to jump to the reference below the muted panel. Search by prop name to include collapsed parts and shared React attributes and events. **Documentation** opens the official source. The **Fluent extensions** section describes the theme classes separately from the component API. The examples use the same background as the page in both skins.

The reference is generated locally before development and production builds. No network request to a documentation site is needed to read the properties. To refresh after editing a wrapper or updating dependencies, run `pnpm --dir playground reference` and restart Vite. Data is generated under `playground/.cache/reference/`, outside the theme and registry.

- [The generator](scripts/reference/generate.mjs) inspects the exported JSX signatures, overloads and unions with TypeScript. It uses installed declarations, JSDoc, Base UI Markdown and the [pinned shadcn prop tables](scripts/reference/shadcn.json). The reference shows declared defaults, including wrapper overrides. A conditional requirement depends on the selected variant. Shared attributes come from the applicable React element type.
- Data Table and Date Picker list the controls used in their compositions. Typography lists native elements. Form uses Base UI directly. The reference covers component props. Package hooks and imperative methods are outside its scope.
- For a shadcn update, check out the exact revision in [registry-install.json](src/demos/registry-install.json) in a separate clone of [shadcn/ui](https://github.com/shadcn-ui/ui). From the workspace root, run `node playground/scripts/reference/import-docs.mjs /path/to/ui`. Review the metadata diff and [wrapper notes](src/reference/sources.ts), then run the tests and build. The importer reads tables without evaluating MDX.
- The in-page notices include licenses for documentation extracted from installed packages. The GitHub symbol comes from [shadcn/ui](https://github.com/shadcn-ui/ui/blob/70304de0518ed66f019ffdc2df51c1703cef23c4/apps/v4/components/icons.tsx) under the [MIT license](LICENSE.shadcn.md).

## Theme classes in the Playground

The [catalog](src/App.tsx) keeps a Microsoft `FluentProvider` mounted so changing skins preserves edits and keyboard focus. In Fluent mode, [CatalogDocument](src/usePlaygroundTheme.ts) shares the provider’s native theme class and `fluent` with `html` for body portals. Nova removes both and uses the original CSS. Both Fluent and Base UI follow the document direction. The appearance control sets `dark`. The distributed theme sets the browser color scheme in each Fluent scope. The catalog supplies the dark browser fallback for Nova.

Keep Fluent control styling in the distributed theme. The Playground owns the preview layout, catalog navigation and document appearance. Loading placeholders respect reduced motion in both skins. The examples preserve stock Nova control behavior, including indeterminate Progress. Use `fluent-toast-inverted` and `fluent-toast-fade` on Toast for the optional surface and single-notification animation.

Copy the composition with its imports and use the theme entry without `layout.css`. Independent labels, links and buttons can use `not-in-[.fluent]:` for their ordinary Tailwind styling. Use `in-[.fluent]:` to reveal Fluent-only options such as table density. Both variants follow the element’s actual ancestors, including in a portal. Keep the examples independent of the catalog’s `.playground` class.

Use `FluentDocumentProvider` when you own the document. The sidebar previews use the same persistent provider setup as the catalog to keep fields mounted when switching skins. The [dialog example](src/ProviderExample.tsx) uses `FluentSectionProvider` for client-side content and a dedicated portal destination. A light section inside a dark document can still match ancestor-based Tailwind `dark:` variants.

The Playground uses the workspace package. When copying the dialog into a registry app, replace `@apvee/shadcn-ui-fluent/section` with `@/components/fluent/FluentSectionProvider` if `aliases.components` is `@/components`. For other aliases, follow the [registry import examples](../README.md#wrap-the-app-in-fluentprovider).

[EmbeddedRoots](src/demos/local/EmbeddedRoots.tsx) creates independent React roots. Open only one modal at a time across roots. Wait for removal and focus restoration before opening another. Follow the [shared page guidance](../docs/embedded.md#coordinate-with-the-host). For a React 18.3.1 host, supply a complete host-converted Fluent v9 theme, derive a stable CSS-safe prefix from each web part’s instance ID and use that instance for both React’s `identifierPrefix` and Fluent’s `idPrefix`. Reuse the root across renders and unmount it on disposal. The roots share Keyborg. Independently built widgets must coordinate [keyboard tracking and CSS](../docs/embedded.md). Check the actual React version supplied by SPFx before using this example. The full catalog uses React 19. See the [integration guide](../README.md#wrap-the-app-in-fluentprovider) for host and component constraints.

The [class reference](../README.md#class-reference) lists the 15 component modifiers, 17 typography roles and 17 custom utilities. See the [utility examples](src/FluentUtilitiesGuide.tsx) and [transcript](src/TranscriptExample.tsx) for native controls alongside stock components. Keep class names literal in scanned files. Check keyboard navigation, focus, contrast and the Nova view after editing the examples.

| What you want to inspect | Where to look |
|---|---|
| A stock control with its original shadcn props | Switch between Nova and Fluent on Button or Select. Look for an override in the [theme CSS](../theme/css/). |
| An explicit appearance or density | Open Alert, Card, Input or Table and use **View source**. Find the receiver in [Component modifiers](../README.md#component-modifiers). |
| A copied block or a native action | Open **Introduction → Style a copied block → Custom classes**. Expand a treatment for the code, keyboard states and compatible classes. See [Custom and copied components](../README.md#custom-and-copied-components). |
| Type and tokens | Compare the computed Typography values with [default web metrics](../README.md#typography). Trace native tokens and semantic roles through [Theme generation architecture](../README.md#theme-generation-architecture). |

### Attributes in imported examples

The shadcn demos retain their own conventions. These attributes belong to the examples and do not extend the theme API.

- Set `dir` at each change of direction. Check icon orientation, grouped corners and alignment inside opposite-direction ancestors. RTL examples use `data-name="language-selector"` for the language picker and `data-lang` for Arabic (`ar`) and Hebrew (`he`). Date Picker sets `data-empty` when no date is selected.
- Message Scroller uses boolean flags for the send and stop actions (`data-hidden`), the anchor message (`data-current`) and active indicators (`data-on`). The chat state uses `data-status`. The Markdown renderer marks code blocks with `data-block`.
- Shortcuts uses `data-size="xs"` on ItemGroup.
- Compositions use `data-icon` with `inline-start` or `inline-end`, `data-disabled` and `data-invalid` on Field, `data-state="selected"` on rows and the standard `checkbox-group`, `calendar` and `input-group-control` slots. The `calendar-hijri` demo uses `data-day`, `data-selected-single`, `data-range-start`, `data-range-middle` and `data-range-end` to track dates and ranges.
- Other attributes generated by shadcn, Base UI and dependencies describe control state such as focus, open popups and scrolling. File identifiers like `data-table-demo` and the message type `data-deployment` are application strings.

## Sources and theme

The 64 files in `src/components/ui/` are the original shadcn CLI **4.24.1** output from the Base Nova mirror at commit `c666d3cf934de461faf5ebfb24717cf06ab3bbd5`. Form is a registry metadata entry. React 19.2.3 supports the original Nova implementations of Questionnaire and Message Scroller.

The demos and gallery cards come from the same revision. Adaptations include internal paths, gallery layout and Next.js links. Chat examples use the mock transport from shadcn. Some upstream images use external URLs. See the [shadcn license](LICENSE.shadcn.md).

### Refresh official demos

Development, tests and builds use the versioned examples. Only a refresh needs a separate local [shadcn/ui checkout](https://github.com/shadcn-ui/ui) at the [pinned revision](src/demos/registry-install.json) and the Base Nova JSON files generated from it.

In that checkout, install the locked dependencies and run the [upstream registry build](https://github.com/shadcn-ui/ui/blob/c666d3cf934de461faf5ebfb24717cf06ab3bbd5/apps/v4/scripts/build-registry.mts) with the [pinned tools](../registry/upstream.json). The targeted build writes `apps/v4/public/r/styles/base-nova/`.

```sh
pnpm install --frozen-lockfile
pnpm --dir apps/v4 registry:build --registry base-nova
```

Return to this repository. Use absolute paths and start with a clean checkout so you can review the generated changes.

```sh
UI=/absolute/path/to/shadcn-ui
pnpm --dir playground import:examples "$UI/apps/v4/public/r/styles/base-nova" "$UI"
pnpm --dir playground test
git diff -- playground
```

The importer checks the checkout commit, local edits in the source paths and the SHA-256 digest of the UI names and example sources, including the shared wrapper. The local [example wrapper](src/demos/example.tsx) owns the source controls and stays outside the import destinations. Compare it with the original wrapper when upgrading. A mismatch stops the refresh before writes. For an intentional upstream update, review the new sources and the reported digest before changing the pins. The component hashes cover the installed controls separately. Repeat the import with the same inputs and check that the diff stays identical.

If an imported file is missing from the new selection, the refresh stops before writing anything. Review the listed files and move customizations to `local/` or remove obsolete files before retrying.

After adapting paths, the importer uses TypeScript’s `RemoveUnused` mode on the incoming files in memory. Each refresh starts from the original imports, so an import becomes available again if upstream starts using it. Keep side effects explicit with bare imports such as `import "./style.css"`. Compare the local [Message page](src/demos/local/pages/message-example.tsx) and [Input Group RTL preview](src/demos/local/previews/input-group-rtl.tsx) manually when updating shadcn.

### Add or customize an example

[ComponentPage](src/demos/ComponentPage.tsx) resolves pages by file name. Keep a single main example per component. The eight Sidebar previews have their own [frame host](src/demos/SidebarExamples.tsx).

- For a customized main example, move `upstream/<name>-example.tsx` to `local/pages/` under `src/demos/`. Record the original path, revision and license. The importer skips the local version. Compare it manually with future upstream changes.
- For an extra section, add `local/extras/<name>.tsx` with a default export. To share a preview across pages, add its ID to the [manifest](src/demos/audit-upstream/manifest.json). Place custom previews in `local/previews/`. IDs ending in `-rtl` get language and direction controls.
- Keep custom Data Table, Date Picker and Typography previews in `local/documented/` with their original file names and named exports. The importer wires them into the documentation pages.
- List each card in [Gallery order](src/demos/preview/cards.ts) with its path under `src/demos/`. The importer refreshes `preview/cards/` entries and leaves `local/cards/` untouched. Remove the source file when retiring a card.
- A refresh collects Lucide names from literal `lucide="…"` attributes in imported and local examples. Use direct icon imports for new local examples. Keep the API reference refresh separate.

The [theme package](../theme/) maps native provider references to semantic roles and Tailwind utilities. Component styles also read Fluent tokens directly for states such as Button hover and press. [Playground themes](src/providerThemes.ts) supply the Web, Teams, Office and custom palettes.

Nova uses the neutral preset, Geist, Lucide, default radius, default menu and subtle menu accent. Fluent maps colors, chart colors, fonts, radii and shadows to Fluent Design. Medium tables keep Base Nova row sizing. Small and Extra small apply the [compact density classes](../README.md#component-modifiers). Examples manage sorting and selection.

The catalog [merges `SHADCN_FLUENT_RADIUS_TOKENS` last](src/providerThemes.ts) to match Document and Section. At a 16 px root font size, compare the [corner radii](../README.md#corner-radii) from `xs` through `4xl`. Nova values of 2, 6, 8, 10, 14, 18, 22 and 26 px become 2, 4, 6, 8, 12, 16, 24 and 32 px. The base radius changes from 10 to 8 px. On Button, check 6 px corners for XS and Small and 8 px for Default and Large. The stock Badge keeps a pill shape.

Compare [Button sizes](../README.md#layout-and-responsive-classes) at the same root size in both skins. Small, default and large text buttons should measure 28, 32 and 36 px high. Check that icons keep their utility sizes and that Card and Dialog retain their padding and gaps. The [directional spacing scale](../README.md#spacing-and-motion) reads ten pixel tokens per axis. In browsers with CSS length division, `gap-3` reads horizontal M for columns and vertical M for rows, scaled with the root font. Explicit `px-(--space-x-md)` uses the exact provider value. Structural classes such as `h-8`, arbitrary values and the Card’s own `--card-spacing` stay under application control.

Run `pnpm test:parity` after the workspace build to include the provider, compiled token, spacing and isolated section fixtures. These exercise direct aliases, asymmetric themes, external components, Streamdown and the fallback to ordinary Tailwind spacing.

## Edit and verify

The Playground imports `@apvee/shadcn-ui-fluent/tailwind.css` through `workspace:*`. Edit component styles in `theme/css/` to preview changes without packing an archive. Edit token mappings in `theme/scripts/` and shared provider radii in [`theme/src/radius-tokens.ts`](../theme/src/radius-tokens.ts). Run `pnpm build:theme` to rebuild CSS and providers, then `pnpm build:registry` to refresh the registry items.

From the workspace root, run these checks for the Playground alone.

```sh
pnpm --dir playground test
pnpm build:playground
```

To run the Chromium regressions against the production build, use the same `PLAYGROUND_BASE` as the build. Install Chromium once.

```sh
pnpm --dir playground exec playwright install chromium
pnpm --dir playground test:browser
```

Tests verify the catalog, import safeguards, theme dependency, all 64 shadcn component hashes, global accent presets and component reference. The build regenerates the reference, checks TypeScript and writes `playground/dist/`.

The test suite includes `pnpm --dir playground check:unused`. It enables TypeScript’s unused local and parameter checks. The only allowed diagnostic is TS6133 on the original React import in [Scroll Area](src/components/ui/scroll-area.tsx). When a shadcn update removes that diagnostic, the [test](scripts/unused.test.mjs) fails so you can remove the exception and require zero diagnostics.

For the whole workspace, run `pnpm test`, `pnpm typecheck` and `pnpm build`. Follow the [local installation guide](../README.md#try-the-registry-locally) to test the CLI artifacts in a separate app.

### Screen reader checks

Use the production build and record the screen reader, browser, operating system, theme and mode. Repeat each flow in Nova and Fluent. Listen for the role, name and state as well as the focus destination.

1. In **Introduction**, activate **Pin report** and then **Clear pin**. Confirm that the pressed state changes and focus returns to the enabled Pin report button.
2. Expand **Try the transcript outline**, open the outline and select an entry. Check the current location and the destination in the transcript. Return to the trigger and Tab into the scrollable region.
3. In **Dialog → Chat Settings**, verify the title and description. Try to navigate to background content while the dialog is open. In **General**, open **Theme** and listen for the field context and selected option. Escape should close the list first, then the dialog and restore focus to Chat Settings.
4. In **Data Table**, check the selection and actions column names in both directions. Sort by email in both directions. Check that the announced order matches the rows and that each row menu can be identified in context.

Record the actual spoken phrases and any differences between modes. Keyboard and accessibility-tree assertions alone cannot verify speech output.

## GitHub Pages

After checks pass on a push to `main`, GitHub Actions publishes only `playground/dist`. Pull requests and tags run checks without deploying. To reproduce the Pages paths locally, run `PLAYGROUND_BASE=/shadcn-ui-fluent/ pnpm build` from the workspace root.

### Narrow layouts and token changes

Check Chart at 1024px and Trace at 320px. The tooltip illustration should stack when its own panel cannot fit two 224px columns. Trace titles should truncate without expanding the document. At 320px check the avatar menu, Tabs and long API names with a 20px root font. Tab lists and tables may scroll inside their own panels. Compare 767 and 768 px in both skins with 16, 20 and 32 px root fonts. The catalog allocates a 15 rem column when 38 rem remains for content. Below that width, **Open catalog** opens a sheet. The header wraps and its own container reveals the shadcn/ui wordmark at 60 rem.

Check both directions at actual browser zoom. Open search with Ctrl+K or Cmd+K, type a filter and resize across the 53 rem boundary. Confirm the search survives, the arrow keys move focus and Escape returns to the trigger after clearing the filter and closing the sheet. Check that the header actions remain reachable and that wide examples scroll inside their previews.

In **Carousel → Plugin**, activate Next with the keyboard at 320, 390 and 768 px. Verify that Previous is visible and receives focus. In **Dialog → Chat Settings**, confirm that Close and all four General selectors stay inside the viewport.

In Introduction, open the nested provider dialog and type a note. Change the accent with the keyboard. Check both primary buttons at rest, on hover and when pressed. The dialog should follow the theme of its portal destination. Verify that the note and focus stay intact and Escape returns focus to the trigger.

## Keyboard and narrow-screen checks

At a 32 px root size, scroll the calendar inside **With Presets** to reach both ends of a week. In **Questionnaire → Resume**, verify that Reset changes, Previous and Next remain separate. The distributed theme handles these two cases. Wide examples can still scroll inside their preview.

Two behaviors in the pinned originals need separate checks on upgrade. Calendar Single can update the focused-day marker without moving DOM focus when pressing an arrow. Selecting a day can rebuild the grid and return focus to the document. Dismissing a Toast with Escape from its close button can also leave focus on the document. Verify the actual active element as well as the visible highlight.
