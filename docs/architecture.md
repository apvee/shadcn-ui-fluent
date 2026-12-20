# Theme architecture

Nova Fluent changes the appearance of existing Base Nova controls. The application owns the component files, class merging, interaction logic and choice of Microsoft theme. The registry supplies scoped CSS and provider sources.

For installation and supported class names, use the [public API](../README.md#public-api-for-v1). For a file-by-file map, see the [theme source guide](../theme/README.md).

## From registry to rendered control

```mermaid
flowchart TD
    T[Fluent token references] --> C[Scoped CSS rules]
    C --> G[Registry generator]
    P[Provider and helper sources] -->|file paths| G
    G --> R[registry.json]
    R --> S[shadcn CLI]
    P -->|file contents| S
    S --> A[Application CSS]
    S --> W[Local provider components]
    A --> B[Tailwind build]
    M[Application markup] -->|class names| B
    B --> V[Base Nova controls and overlays]
    F[Active Microsoft theme] --> W
    W -->|CSS variables and scope| V
```

**Generation.** The [generator](../scripts/generate.mjs) assembles one `registry:theme` item named `fluent`. The root manifest stores CSS and file paths. The built item at `dist/registry/fluent.json` includes the contents of the four provider and helper files and three license notices. A comment in a distributed source can therefore change the artifact and trigger an overwrite prompt during an upgrade.

**Installation.** The CLI merges rules into the CSS entry configured in `components.json` and copies sources under the components alias. Keep the existing Nova semantic aliases. The private workspace build supplies the Playground with ESM and type declarations. Applications compile their installed sources locally.

**Compilation.** Tailwind scans for complete class names. A utility assembled from fragments at runtime can be absent from the compiled CSS. Use literal alternatives in scanned files and include copied component sources in the scan. Use the same scan when comparing CSS sizes.

**Rendering.** The provider exposes the current brand and mode through CSS variables. Switching the theme updates mounted controls and their overlay destinations without rebuilding the stylesheet.

## Runtime ownership

Choose the owner according to where an overlay renders. A React child can inherit context while its popup sits outside the CSS scope of its trigger.

| Owner | Scope | Portal behavior |
| --- | --- | --- |
| [Document](../theme/src/FluentDocumentProvider.tsx) | One owner for the whole document | Mirrors the theme class, `.fluent`, dark mode and direction onto `html` so body portals inherit them. Restores prior state on cleanup. |
| [Section](../theme/src/FluentSectionProvider.tsx) | Client-rendered subtree | Creates a scoped Base UI portal under the owning document’s body. Ordinary controls stay in the local host to preserve keyboard navigation. |
| [Existing FluentProvider](../README.md#reuse-an-existing-fluentprovider) | Application-defined boundary | The application supplies the activation class, radius overrides, mode and matching scope for external portals. |

Both wrappers merge the [radius overrides](../theme/src/radius-tokens.ts) last. Native Fluent controls inside the same boundary also receive those values. An explicit `dir` overrides the inherited direction. Set the initial HTML direction consistently during server rendering.

The [mode resolver](../theme/src/theme-mode.ts) honors an explicit `mode`. Otherwise it treats an opaque hexadecimal `colorNeutralBackground1` with relative luminance below 0.18 as dark. Unsupported formats and translucent colors default to light. Supply a complete theme and specify the mode for dynamic colors.

A Section scopes the theme. Tailwind Preflight, host rules and dark ancestor selectors can still cross that boundary. For independent roots, follow the [embedded guide](embedded.md) for stylesheet isolation, React and Fluent ID prefixes, shared keyboard tracking and modal coordination.

## How a token reaches a control

Consider a primary Button inside a nested brand.

1. The control requests `bg-primary`. Nova’s inline Tailwind alias makes the compiled declaration read `var(--primary)`.
2. The [semantic mapping](../theme/scripts/theme/tailwind.ts) binds `--primary` to `var(--colorBrandBackground)`.
3. Microsoft’s theme class supplies the native value. The [CSS assembly](../theme/scripts/theme/nova.ts) repeats the binding at provider boundaries so the nested brand resolves its own color.
4. An overlay reads variables from its DOM ancestors. Inspect the popup as well as the trigger when a brand changes.

Overriding a native variable on a descendant can leave an inherited alias pointing to the parent’s computed value. Add `data-token-boundary` on that descendant to recompute the aliases. Update any separate portal destination as well.

Prefer semantic roles for application styles. Two roles can share a color today and diverge in another theme. Use an exact native token only when its specific meaning is required. For ambiguous Tailwind arbitrary values, specify the data type so a font size cannot displace a text color during class merging.

## Choosing where to style a component

Inspect the final DOM after `cn()` merges classes. Identify the slot receiving the class, the state attribute and the declaration that currently wins. Then choose the first approach that satisfies the requirement.

| Order | Mechanism | When to use it |
| --- | --- | --- |
| 1 | Semantic token | A shared role such as foreground, surface or border already represents the intent. |
| 2 | Scoped rule in `@layer components` | A component needs a default that normal utilities can override, such as a Card shadow. |
| 3 | Targeted correction in `@layer utilities` | A stock utility still wins. Match its actual class and state so replacing it removes the correction. |
| 4 | Targeted `@utility` | Emission must depend on a scanned candidate or on its order relative to responsive variants. |

For example, the [field rules](../theme/scripts/theme/fields.ts) draw the focus line with a background image. The fill remains independently configurable. Check `bg-none`, `transition-none`, invalid fields and keyboard focus together. Removing a decorative gradient must leave a visible focus indicator.

Use `:where()` to limit specificity. Preserve the order of equally specific declarations inside each layer. The [layout rules](../theme/scripts/theme/layout.ts) release physical margins with `revert-layer` before applying logical offsets. Test one-sided overrides in both directions and at a responsive breakpoint.

The CLI matches selector text during reinstallation. The generator stabilizes selectors that Prettier wraps differently at different print widths. Preserve its empty CSS comments when changing formatting.

## Interaction and accessibility

- **Actions.** Check [action rules](../theme/scripts/theme/actions.ts) for disabled ancestors, editable controls and draggable elements. Verify hover, press, current item and keyboard focus independently. A menu can open on pointer down before the trigger receives the expected active state.
- **Surfaces.** A selectable child must not change its parent Card’s state. Test [surface rules](../theme/scripts/theme/surfaces.ts) with links, checkboxes, disabled rows and sorting. Keep the header and row heights aligned at every table density.
- **Controls.** Verify [motion and forced-color rules](../theme/scripts/theme/controls.ts) with reduced motion and system colors enabled. A progress indicator must remain understandable when animation stops.
- **Appearance utilities.** Apply [opt-in treatments](../theme/scripts/theme/appearances.ts) to the element that owns the paint. Invert individual notifications rather than changing the whole toaster. Check text contrast on the actual background, including selected rows and hover states.

Keep a Nova sibling outside the Fluent scope as a control. Compare light and dark modes, nested brands and explicit consumer overrides. The [validation guide](validation.md) describes which automated checks cover these cases and what needs manual review.
