# shadcn/ui Fluent | Playground

Compare Base Nova and [Nova Fluent](../README.md) on the same components in Vite. The 68 pages cover 64 installed UI files and four compositions. Form uses Base UI directly. Data Table, Date Picker and Typography combine existing controls or native elements. Gallery offers 28 larger examples.

## Run locally

Use Node 22.20.0 and pnpm 10.33.4. Run these commands from the workspace root.

```sh
corepack enable
pnpm install --frozen-lockfile
pnpm dev
```

For a Vite `504 Outdated Optimize Dep`, stop the server, run `pnpm --dir playground dev --force` on the same port and reload.

## How the Playground applies the theme

Development and production builds run [the installer](../scripts/consumer-install.mjs) in a temporary Base Nova app. The shadcn CLI reads [registry.json](../registry.json) and its source files through a [local fixture](../scripts/github-fixture.mjs). It merges `fluent` into a copy of [src/index.css](src/index.css). [The app](src/main.tsx) loads the result from `.cache/index.css`. For theme changes, edit the [theme sources](../theme/README.md), rebuild the registry and restart Vite. Leave the generated cache and stock UI files alone.

The [catalog](src/App.tsx) keeps Microsoft's `FluentProvider` mounted so edits survive a skin switch. [providerThemes.ts](src/theme/providerThemes.ts) combines each brand and mode with the shared radius tokens. [CatalogDocument](src/theme/CatalogDocument.tsx) adds `fluent` and the generated theme class to `html` for body portals in Fluent mode. Nova removes both while preserving the selected light or dark mode. Embedded sidebar previews follow their own catalog.

The [Section example](src/introduction/ProviderExample.tsx) and [independent roots](src/demos/local/EmbeddedRoots.tsx) use the compiled providers from the private workspace. When copying examples into an application, use [the installed source paths](../README.md#wrap-the-app-in-fluentprovider), for example `@/components/fluent/FluentSectionProvider`.

## Compare themes

The catalog opens in Fluent Design. Use Tab and the arrow keys to change the theme and appearance. It remembers the mode and accent. Select **Fluent accent** to compare Web, Teams and Office. See the [provider themes](src/theme/providerThemes.ts) and [Fluent UI license](LICENSE.fluentui.txt).

See [Introduction](src/introduction/Introduction.tsx) for provider imports and [local installation](../README.md#try-the-registry-locally) for an unreleased checkout.

### Things to try

| Page | Check |
|---|---|
| Introduction → Interaction states | Edit Project name, switch skins and verify the value stays in place. Try Invalid input, Read-only input and Disabled. Tab to the field and hold down Reset to compare focus and press. |
| Introduction → Try a nested palette and dialog | Edit the note. Use Change accent and Switch direction with the dialog open. Check both buttons and confirm Escape returns focus to the trigger. |
| Introduction → Compare two independent roots | Compare the Teams and Teams High Contrast menus. Close the example to unmount both. The [shared page guide](../docs/embedded.md) covers modal coordination, stable IDs and keyboard tracking. These simulated widgets run on React 19. |
| `?component=alert`, `?component=card` | Read [Alert intents](src/demos/AlertIntents.tsx) and [Card appearances](src/demos/CardAppearances.tsx) to see which variants and classes the examples supply. Try checkbox selection and disabled cards. |
| `?component=input`, `?component=input-group` | Compare [field appearances](src/demos/FieldAppearances.tsx), invalid states and keyboard focus. Try the Reset action in the multiline example. |
| `?component=data-table` | In Fluent, change [density and Card](src/demos/TableDensity.tsx) while sorting. Check that the header matches the row height at each density in both directions. Verify corners, filters, selection and pagination. |
| `?component=toast`, `?component=sonner` | Show an inverted notification in both light and dark modes. Compare it with the default notification. |
| `?component=tooltip` | Compare Basic with [Inverted appearance](src/demos/local/extras/tooltip.tsx). Hover or focus the button and check that the arrow matches the popup. |
| `?component=typography` | For individual snippets, wrap the copied example in `<article className="fluent-typography">` or choose a [Fluent type role](../README.md#typography). |
| `?component=button-group`, `?component=drawer` | Switch direction and check icon placement, corners and opening side. Some stock Nova utilities use physical edges. |
| `?component=dialog`, `?component=popover` | Check popup colors in both modes. Tab through actions, dismiss with Escape and check the active element. |

## Navigation and example source

[Catalog navigation](src/catalog/useCatalogNavigation.ts) manages URL changes, example links and scroll restoration. [ComponentPage](src/demos/ComponentPage.tsx) loads demos on demand. [AsyncSection](src/components/AsyncSection.tsx) isolates loading and errors so a failed section leaves the rest of the catalog usable.

Press **⌘ K** or **Ctrl K** to search the catalog. Spaces and hyphens are optional. Use the arrow keys to move through results, Enter to open one and Escape to clear the filter.

**On this page** lists the visible demos in page order. Use the link icon beside **View source** to share a specific example, such as `?component=alert#fluent-intents`. Keep titles unique within a page. The `fluent` prop on a local example labels an illustration in the catalog. Follow **View source** to see its Tailwind classes.

**Example** includes the selected component, imports and local declarations, without the Playground layout. Shared templates include the selected field type or sidebar layout. **Uses Playground helpers** identifies snippets with additional project imports or local styles. **Full file** shows the original TSX and highlights the selected lines. **Copy** copies the current view without line numbers. Expand the code to read it in a dialog. Escape restores the inline viewer, then returns to the example trigger.

[The Vite plugin](scripts/source/example-sources.ts) indexes the original TSX. [The viewer](src/source/SourceViewer.tsx) loads the selected file on demand. Keep static titles unique within a file and define examples as top-level functions. Standalone previews and Gallery cards should have one exported function.

## Component API Reference

Use the **API Reference** link above the examples to jump to the reference below the muted panel. Search by prop name to include collapsed parts and shared React attributes and events. **Documentation** opens the official source. The examples use the same background as the page in both skins.

The reference is generated locally before development and production builds. No network request to a documentation site is needed to read the properties. To refresh after editing a wrapper or updating dependencies, run `pnpm --dir playground reference` and restart Vite. Data is generated under `playground/.cache/reference/`, outside the theme and registry.

- [The generator](scripts/reference/generate.mjs) inspects the exported JSX signatures, overloads and unions with TypeScript. It uses installed declarations, JSDoc, Base UI Markdown and the [pinned shadcn prop tables](scripts/reference/shadcn.json). The reference shows declared defaults, including wrapper overrides. A conditional requirement depends on the selected variant. Shared attributes come from the applicable React element type.
- Data Table and Date Picker list the controls used in their compositions. Typography lists native elements. Form uses Base UI directly. The reference covers component props. Package hooks and imperative methods are outside its scope.
- For a shadcn update, check out the exact revision in [registry-install.json](src/demos/registry-install.json) in a separate clone of [shadcn/ui](https://github.com/shadcn-ui/ui). From the workspace root, run `node playground/scripts/reference/import-docs.mjs /path/to/ui`. Review the metadata diff and [wrapper notes](src/reference/sources.ts), then run the tests and build. The importer reads tables without evaluating MDX.
- The in-page notices include licenses for documentation extracted from installed packages. The [header](src/catalog/Header.tsx) credits shadcn/ui for the GitHub symbol under the [MIT license](LICENSE.shadcn.md).

## Copying examples

Keep full class names in scanned files. Check copied examples outside the Playground layout and test body portals separately. The [dialog example](src/introduction/ProviderExample.tsx) uses Section for a local portal. A dark ancestor can still activate `dark:` in a light section. Use [scoped CSS](../docs/embedded.md#build-the-stylesheet) for shared hosts.

[EmbeddedRoots](src/demos/local/EmbeddedRoots.tsx) gives each root distinct React and Fluent ID prefixes. Open one modal at a time across roots. Verify keyboard focus after disposing each root. For older hosts, check [React 18.3.1 and refs](../README.md#react-1831-and-refs) before choosing controls.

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

## Edit and verify

For the browser matrix and the limits of screenshot comparisons, see [Testing and validation](../docs/validation.md#browser-validation).

For the Playground alone, start with a current registry and run these checks from the workspace root. The build regenerates the API reference, checks TypeScript and writes `playground/dist/`.

```sh
pnpm --dir playground test
pnpm build:playground
pnpm --dir playground exec playwright install chromium
pnpm --dir playground test:browser
```

Use the same `PLAYGROUND_BASE` for build and browser tests. After building, `pnpm test:parity` compares representative examples in light and dark against v0.9.0 and runs the provider checks. Inspect `dist/validation/catalog/index.html` and `catalog.json` together. See [Contributing](../CONTRIBUTING.md) for all CI checks.

The [browser entry point](tests/browser.test.ts) runs the [catalog suites](tests/browser/) with one preview server and one Chromium instance. For a focused run after building, use `pnpm --dir playground exec node --test tests/browser/navigation.test.ts` or replace the filename with `loading.test.ts`.

The [navigation tests](tests/browser/navigation.test.ts) cover repeated visits, scroll restoration, fragments and keyboard focus. The [loading tests](tests/browser/loading.test.ts) check that an unavailable module leaves the catalog usable and that Button loads fewer than 30 JavaScript files. The [Vite configuration](vite.config.ts) groups the shared demo icons separately from the shell. Keep the shell group first so Introduction can load without the demo icons.

If a section fails to load, other sections and the catalog navigation remain available. Once the files are available again, reload the page. WebKit can retain the failed import across reloads. In that case, open the URL in a new tab.

The [unused declarations test](tests/unit/unused.test.mjs) currently allows only TS6133 for the React import in [Scroll Area](src/components/ui/scroll-area.tsx). Remove the exception when the upstream source changes.

### Screen reader checks

Use the production build and record the screen reader, browser, operating system, theme and mode. Repeat each flow in Nova and Fluent. Listen for the role, name and state as well as the focus destination.

1. In **Introduction**, choose **Invalid input** and focus **Project name**. Check the label, invalid state and associated error.
2. Expand **Try the transcript outline**, open the outline and select an entry. Check the current location and the destination in the transcript. Return to the trigger and Tab into the scrollable region.
3. In **Dialog → Chat Settings**, verify the title and description. Try to navigate to background content while the dialog is open. In **General**, open **Theme** and listen for the field context and selected option. Escape should close the list first, then the dialog and restore focus to Chat Settings.
4. In **Data Table**, check the selection and actions column names in both directions. Sort by email in both directions. Check that the announced order matches the rows and that each row menu can be identified in context.

Record the actual spoken phrases and any differences between modes. Keyboard and accessibility-tree assertions alone cannot verify speech output.

### Narrow layouts and token changes

Check Chart at 1024px and Trace at 320px. The tooltip illustration should stack when its own panel cannot fit two 224px columns. Trace titles should truncate without expanding the document. At 320px check the avatar menu, Tabs and long API names with a 20px root font. Tab lists and tables may scroll inside their own panels. Compare 767 and 768 px in both skins with 16, 20 and 32 px root fonts. The catalog allocates a 15 rem column when 38 rem remains for content. Below that width, **Open catalog** opens a sheet. The header wraps and its own container reveals the shadcn/ui wordmark at 60 rem.

Check both directions at actual browser zoom. Open search with Ctrl+K or Cmd+K, type a filter and resize across the 53 rem boundary. Confirm the search survives, the arrow keys move focus and Escape returns to the trigger after clearing the filter and closing the sheet. Check that the header actions remain reachable and that wide examples scroll inside their previews.

In **Carousel → Plugin**, activate Next with the keyboard at 320, 390 and 768 px. Verify that Previous is visible and receives focus. In **Dialog → Chat Settings**, confirm that Close and all four General selectors stay inside the viewport.

In Introduction, open the nested provider dialog and type a note. Change the accent with the keyboard. Check both primary buttons at rest, on hover and when pressed. The dialog should follow the theme of its portal destination. Verify that the note and focus stay intact and Escape returns focus to the trigger.

### Keyboard and narrow-screen checks

At a 32 px root size, scroll the calendar inside **With Presets** to reach both ends of a week. In **Questionnaire → Resume**, verify that Reset changes, Previous and Next remain separate. Wide examples can still scroll inside their preview.

Repeat these checks in Nova and Fluent when upgrading the reference controls. Inspect `document.activeElement` alongside the visual highlight.

- **Calendar → Single**. Focus a selected day in the middle of a month. Press Right Arrow, then Enter. In the pinned version the focused-day marker advances but the original button keeps focus. Enter can deselect the original day and leave focus on the document.
- **Toast**. Focus the trigger, press Enter, then F6. Tab through the toast to its close button and press Escape. Focus returns to the trigger. Repeat with programmatic focus directly on the close button, skipping F6. Escape then leaves focus on the document.

## GitHub Pages

The Pages job is configured to deploy only `playground/dist` after verification on a push to `main`. Pull requests and tags run checks without deploying. To reproduce the Pages paths locally, run `PLAYGROUND_BASE=/shadcn-ui-fluent/ pnpm build` from the workspace root.
