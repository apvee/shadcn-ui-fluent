# Fluent theme engine for shadcn Base Nova

**Second architecture review · 17 December 2026 · Product baseline `61f2eac` · Supersedes the proposal in `05268ed`**

**Keep one theme. Generate regular families from typed data and keep Nova selectors in native CSS.** Replace the proposed marker-based renderer with a smaller change. Generate all 17 typography utility definitions from the existing Fluent catalog. Let the CSS for Alert read local values selected by four on-demand intent classes. Keep automatic styling for stock controls and offer focused classes for uncovered parts in custom or copied source.

**Recommended sequence.** Convert typography first. Introduce Alert classes with temporary support for existing callers. Treat the two custom classes as independent candidates. The [attribute migration study](visual-variants.md) compares 11 designs including a staged 23-class option. On the same app fixture the staged option saved 266 gzip bytes with no candidates and 152 with two. It cost 439 extra when all were detected. The distribution still exceeds its current compressed limits.

The strongest argument for the previous design was that one edit could change two targets. Our comparison reproduced that benefit. It also exposed a flawed test, two new source copies, no reduction in shipped bytes and a more serious risk. A copied control can receive the right theme and still lose the visual meaning its author intended.

**Status.** This is a design decision for review. The examples below are isolated prototypes. The package does not yet export the proposed classes. No Nova control, theme file, installer or budget has changed.

| Decision | Evidence |
|---|---|
| Which visual attributes can become Tailwind classes? | [Attribute decisions and benchmarks](visual-variants.md) |
| Why keep native CSS? | [Alternatives and maintenance comparison](#approaches) |
| What does each build produce? | [Generation and compilation](#generation-and-compilation) |
| How do the classes work? | [Two worked examples](#two-worked-examples) |
| What failed in a real copied block? | [Browser results](#evidence-from-the-second-review) |
| Can the pair ship within the current limits? | [Cost and optimization](#cost-and-optimization) |
| Where should I edit? | [Intervention map](#intervention-map) and [diagnostics](#diagnostics) |
| What evidence remains necessary? | [Release gates](#release-gates) |

## Scope and success criteria

The unit of integration is **the part that paints a property**. File origin is irrelevant. Consider this proposed usage inside an existing Fluent skin.

```tsx
import { Button } from "@/components/ui/button"

export function SaveActions() {
  return (
    <div className="flex items-center gap-2">
      <Button>Save</Button>
      <span className="rounded-sm px-2 text-sm fluent-status-success">Saved</span>
      <a className="underline fluent-focus" href="#details">Details</a>
    </div>
  )
}
```

- The stock Button keeps its automatic treatment. Layout and typography use ordinary utilities. The new classes own a status surface and keyboard outline. Both names are **proposals**.
- A copied block using stock defaults needs zero new classes when those defaults match the intended behavior. Review visual states encoded through color classes. Prefer built-in props or a supported visual variant. Today that may be an attribute. The proposed API favors explicit utility names. A component with a single local exception can keep local CSS.
- The [64 pinned files](../../playground/src/demos/registry-install.json) stay byte-identical. No wrappers, new public role attributes, DOM inspection, upstream rewrites, vendor adapters or separate install profiles. Keep skin, provider and state hooks. Evaluate visual attributes individually, including migration of previously released names.
- The engine targets editable light DOM in the app's stylesheet scope. A real shadow root, a foreign iframe and an opaque third-party component do not follow from copying shadcn source. They are outside this design.
- Keep the existing public CSS export, two registry targets and activation rules. A shared role change must be traceable in both outputs. A Nova selector correction must never force an author to add a utility.
- Separate visual variants on stock components from the two examples for custom markup. A one-to-one utility catalog for 64 components or 467 tokens would multiply public commitments and make a stock control harder to upgrade.

## What exists today

| Source of truth | Responsibility today | Consequence for the redesign |
|---|---|---|
| [Fluent catalog](../../theme/scripts/fluent-tokens.ts) | Validates 459 web-theme keys and eight reference fallbacks. Shares matching light/dark defaults while preserving 20 independent accent names. | Keep one provider lookup per public alias. Sharing a fallback must never couple two provider overrides. |
| [Typed mappings](../../theme/scripts/tailwind.ts) | Maps 32 semantic colors, 85 private roles, scales, palette and 53 inline aliases. Reads the pinned Tailwind defaults for fallback fidelity. | Add a role only when an existing role cannot express the same meaning for a custom provider. |
| [Theme CLI](../../theme/scripts/generate-theme.ts) | Builds one file, [fluent.generated.css](../../theme/css/fluent.generated.css), with fallbacks, boundary variables, palette, Tailwind declarations and 17 typography rules. | Keep the current deterministic renderer, serialization order and three CLI modes. No additional output file is needed. |
| [CSS entry](../../theme/css/tailwind.css) | Loads that file followed by eight authored sheets. Four existing `@utility` definitions extend stock `px-2.5`, `p-4`, `flex` and `grid` for specific Nova markup. | Preserve those definitions and the import order. They are compatibility behavior even though Tailwind compiles them as utilities. |
| [Registry generator](../../scripts/generate.mjs) | Discovers files from entry imports and takes dashless `themeAliases` directly from the typed map. | Keep this independent path. Compare the produced aliases and embedded CSS with the package after generation. |
| [Playground](../../playground/src/index.css) | Imports the actual workspace export, supplies Nova values and selects source paths. | Use it for interaction tests. Use an isolated app for size attribution so demos do not trigger unused classes. |

**Two risks explain the design.** First, a slot can disappear at the call site while the component file still passes its hash check. In the baseline probe a large Button fell from 40 to 36 px. Conversely a bare `role="menuitem"` picked up a Nova hover rule. Second, 815 of 871 declarations in the eight sheets are unlayered, including custom properties. Adding a normal layered class cannot reliably undo an unlayered rule on the same property. Fix accidental matches in the owning CSS. The count measures exposure to cascade conflicts.

## Approaches

| Option | Value | Cost | Verdict |
|---|---|---|---|
| Keep the typed token renderer and author scoped `@utility` definitions in the existing family sheets | Reuses the same provider-aware values. Keeps state and layout beside the component selectors. Existing file discovery and override checks still apply. | A decision specific to two surfaces can require two edits. Exercise the intended relationship with focused tests. | **Use for control-specific rules and custom additions.** |
| Generate the two Nova blocks and utility definitions through comment markers, as proposed in `05268ed` | A single binding can drive two local property selections without changing a global token. | Two working copies, two generated diffs, marker validation and regeneration for unrelated changes. Couples controls that may need to diverge. | **Defer.** The current evidence favors simpler ownership. |
| Generate only a named public utility catalog from typed mappings | Useful for repeated, regular variants. Can discover duplicate public names and document dependencies. | Requires an explicit public list, stable mappings and independent checks. Putting definitions in `fluent.generated.css` would bypass the [handwritten override guard](../../theme/scripts/theme.test.mjs#L412) unless tests change. | Use for the 17 regular text roles with dedicated output checks. Consider an explicit map for other repeated patterns. |
| Generate every selector and token/property combination | Makes the API mechanically enumerable. | Models layout, gestures and accessibility in TypeScript. Exposes internal choices and pays the full distribution cost. | Reject for this scope. |

### Why the previous test favored generation

The earlier proposal counted repeated references as independent decisions. That proves a renderer can propagate an edit. It does not show how often those edits should travel together, which other consumers share the value, or what editing unrelated rules now costs.

[The review script](engine-check.mjs) reconstructs the two marked blocks in memory, compares the resulting sheets with native CSS and mutates the selected references. It simulates the proposed substitutions only. No production renderer or marker parser was built. Both approaches produce **byte-identical family sheets** for the same declarations, so generation itself saves zero shipped bytes.

| Maintenance scenario | Native CSS plus existing tokens | Two-family generator | What matters |
|---|---|---|---|
| Override a provider value | Zero source edits | Zero source edits | Runtime alias resolution already works. |
| Change the global mapping of a semantic role | One typed mapping | One typed mapping | Both paths follow it. Review all consumers. |
| Rebind only Alert icon and status text to another role | Two references | One binding, two changed declarations in the simulation | A real win only when those two targets should move together while the success Toast should stay behind. |
| Switch chart and link to a thinner stroke | Three references including the chart inset | One binding, three changed declarations in the simulation | A useful mechanical invariant. It leaves three other inset outlines unchanged. |
| Change the link independently | One local edit | Split the shared width choice or add a per-target override | Sharing turns an independent change into a new decision about the model. |
| Replay the divider change in `61f2eac` | Edit `focus.css` directly | Edit the source template and regenerate `focus.css` | The divider has no relationship to either pilot class. |
| Add one more custom status with no Nova counterpart | Add its scoped utility if a recurring case warrants it | Support an output with no corresponding marker | Avoid a fictional Nova rule to satisfy a model. |

**The original edge test was invalid for a complete build.** [The Alert border](../../theme/css/feedback.css#L211) is the only existing CSS reader of `--nova-success-border`. Rebinding it and the proposed status border to another role while keeping the old role would trip [the unused-role check](../../theme/scripts/theme.test.mjs#L388). The revised test changes success ink, which [Toast still consumes](../../theme/css/feedback.css#L158). The substitute value is a test stimulus only.

**The proposed input copies cost 336 lines or 10,447 bytes** before adding renderer code, tests or documentation. This is repository maintenance overhead. None of those extra source files would be shipped. The two templates replace just five declarations in two sheets totaling 339 lines. The two pilot definitions together add 462 source bytes to distribution under either architecture.

**History gives limited support for coupling.** At `05268ed` the checkout has 34 commits. Only four affect `theme/css`. Since the role migration at `0474102`, the selected Alert and chart declarations have stayed stable while nearby rules changed. The utility names have no release history. This small sample cannot predict future churn. For a later review use `git log --oneline 05268ed -- theme/css` and compare `git diff 0474102..61f2eac -- theme/css/feedback.css theme/css/focus.css`.

**Reopen the decision when** an actual change repeatedly requires a coordinated change across independent files, or a regression shows these definitions drifting apart. Record the affected consumers, which should diverge, manual edits, regenerated diffs and tests. Prefer a scoped role if its meaning is globally shared. Try a utility-only emitter for a repeated public pattern. Introduce selector generation only if it solves an additional, demonstrated problem. Compare a local fix and a deliberate divergence alongside the coordinated case.

## Generation and compilation

```mermaid
flowchart TD
  F["Pinned Fluent themes and references"] --> C["Validated catalog and fallbacks"]
  C --> M["Typed mappings and scales"]
  T["Pinned Tailwind defaults"] --> M
  M --> B["fluent.generated.css"]
  R["17 typed Fluent text roles"] -->|scoped utilities| B
  B --> E["tailwind.css import graph"]
  A["Nova selectors and stock class extensions"] --> H["Eight native CSS families"]
  U["Alert intent classes and optional custom styles"] --> H
  H --> E
  E --> P["Package export or registry install"]
  M -->|inline aliases for registry| P
  P --> W["Application Tailwind build"]
  X["Detected class names in app sources"] --> W
  W --> D["Browser cascade and provider values"]
```

**One typed value, two CSS consumers, one entry point.** The author writes native rules for the two different targets. The engine centralizes token meaning. Tailwind generates the classes for actual application candidates.

**Three different decisions happen at three different times.**

1. The repository generator writes scoped token CSS and typography. The package and registry distribute that CSS together with the eight authored sheets, including definitions for every supported optional class. The repository build has no knowledge of the consuming application's source. Preserve automatic Nova behavior with zero `fluent-*` candidates.
2. The application build chooses which registered utilities to emit. Ordinary Nova selectors and public aliases remain part of the baseline. Existing extensions of stock classes still follow their own candidates. The [Tailwind utility documentation](https://tailwindcss.com/docs/adding-custom-styles#adding-custom-utilities) and [source detection rules](https://tailwindcss.com/docs/detecting-classes-in-source-files) describe these mechanisms. Pin acceptance to the installed compiler.
3. The browser resolves the active skin, provider variables, matched state and winning declaration. Changing the provider at runtime must update both paths without recompiling. A compiled utility can be present in the stylesheet and inactive on the current element.

### Ownership and guardrails

- Retain the current division of responsibilities. Keep `theme/css/tailwind.css` as the import graph, `fluent.generated.css` as the only generated theme sheet and all eight family sheets directly editable.
- Replace the existing typography wrapping step with 17 top-level utility definitions. Preserve the longhands and check the emitted classes with an independent test. Protect the old Alert syntax during migration using the [measured local variables](visual-variants.md#why-alert-needs-a-different-mechanism).
- Append the two custom pilot definitions at top level in `feedback.css` and `focus.css`. Keep them separate from the automatic selectors. Register no new public namespaces in `@theme`. No `theme/src` copies, build-time marker language, new generator, utility plugin or second import.
- Reuse semantic values and scales before private roles. Allow typed private roles only inside the package. Keep provider lookups, shared fallback ownership and palette formulas in the token generator. Applications can use public aliases in scoped custom CSS.
- Use the existing PostCSS tests to inventory top-level definitions across all sheets. Check unique literal names, expected Fluent ancestor, approved properties and valid role references. Distinguish the four stock class extensions from the public `fluent-*` list. Fail if a new definition bypasses scoping or reaches a raw provider name.
- Keep the class name in one CSS definition. A test may enumerate the supported public API independently. Do not duplicate every CSS rule in a TypeScript model. Verify individual properties and intended differences using computed styles in a production build.

## Two worked examples

### Success in an Alert and a custom label

Follow the existing [Alert source](../../playground/src/components/ui/alert.tsx) and [success branch](../../theme/css/feedback.css#L208). Nova supplies `border` and a text style. The surrounding theme rule already sets body text, layout, icon placement and title weight. Preserve that division.

| Role | Provider property through its public alias | Automatic Alert | Optional status |
|---|---|---|---|
| `success` | `--colorStatusSuccessBackground1` | Background | Background |
| `success-border` | `--colorStatusSuccessBorder1` | Border color only | Border color in a full thin solid border |
| `success-foreground` | `--colorStatusSuccessForeground1` | Icon variable only | Text color |

For example, the provider value or light/dark fallback feeds `--fluent-colorStatusSuccessBackground1`, then `--nova-success`, then both backgrounds. The first block already exists. The second is the proposed addition.

```css
/* Within the existing Alert rule in feedback.css */
&[data-intent="success"] {
  --nova-alert-icon: var(--nova-success-foreground);
  background-color: var(--nova-success);
  border-color: var(--nova-success-border);
}

/* At the top level of the same sheet */
@utility fluent-status-success {
  :where([data-skin="fluent"]) & {
    background-color: var(--nova-success);
    color: var(--nova-success-foreground);
    border: var(--stroke-thin) solid var(--nova-success-border);
  }
}
```

**What must stay different.** The Alert body keeps `var(--foreground)`, the existing SVG selector reads the icon variable and the utility adds a border that can change dimensions. Avoid applying the utility to an Alert. [Toast](../../theme/css/feedback.css#L157) consumes only success ink. A provider update reaches that consumer too. A warning treatment would need an explicit icon decision because the current Alert uses `warning-icon` and the foreground role is distinct.

**Acceptance probe.** Render an Alert with an icon, title, action and description beside a span and a stock Button. Override only the success background on an inner token boundary. Both backgrounds must follow it. Change only the success foreground next. Verify the Alert icon and span text change while body text stays constant. Check border widths, multiline layout, a sibling outside the skin and an unrelated toast.

### Keyboard focus on a chart and a link

The [chart surface](../../theme/css/focus.css#L5) already shares the thick stroke and focus color with other rules. Keep this existing selector unchanged. The link needs a different offset.

```css
/* Existing chart selector in focus.css */
[data-skin="fluent"] [data-slot="chart"] .recharts-wrapper svg.recharts-surface:focus-visible {
  outline: var(--stroke-thick) solid var(--nova-focus-outline);
  outline-offset: calc(-1 * var(--stroke-thick));
}

@utility fluent-focus {
  :where([data-skin="fluent"]) &:focus-visible {
    outline: var(--stroke-thick) solid var(--nova-focus-outline);
    outline-offset: 2px;
    @media (forced-colors: active) { outline-color: Highlight; }
  }
}
```

The provider controls `strokeWidthThick` and `colorStrokeFocus2`. The chart draws inward to avoid clipping. The link needs an outer outline and a system color in forced colors. Keep the offset local. The [table](../../theme/css/table.css#L93), [sidebar](../../theme/css/actions.css#L104) and [item](../../theme/css/surfaces.css#L454) keep their current rules. Their offsets, shadow resets and radius behavior are separate review decisions. The new class does not grant focusability, handle keys, add semantics or suppress native focus elsewhere.

**Acceptance probe.** Tab to a chart surface, a link and an invalid Input in sequence. Check focus visibility, outline width, offset direction, forced colors and visible area inside clipped containers. Override stroke width and focus ink independently. Verify that only intended properties change. A clipped link needs a local layout correction or a separately justified inset treatment. Leave the existing field ring and underline logic intact.

### When to add more

1. Show an uncovered effect in real editable source. Reproduce it in two uses or document a specific accessibility requirement. Try a stock component, supported prop, semantic utility and existing scale first.
2. Keep a problem exclusive to Nova in the affected automatic rule. A utility can serve custom markup without inventing a matching stock rule. Choose its owning family by effect.
3. Record the approved name, affected properties, skin requirements, known conflicts, measured cost and accessible examples. After release, treat removal or renaming as a public compatibility change. Preserve literal name detection for any transitional aliases.

## Evidence from the second review

Run `node docs/audit-fluent/engine-check.mjs --browser` with the workspace dependencies and Playwright Chromium installed. Omit `--browser` for the source, distribution and CSS comparisons. The script verifies the 64 pinned UI hashes, reads the two proposed definitions in this document and inserts them into **temporary copies** of the actual family sheets. It scans copies of all 64 UI sources, the copied Alert and Chart examples and a small React entry. It imports the copied CSS graph locally. The fixture removes gallery CSS, external fonts and unrelated scan paths. The two interactive builds mount React in Chromium. This is a broader source scan than the original Button fixture. Scanning 64 files does not render 64 controls.

| Case observed | Measured result | Design consequence |
|---|---|---|
| Copied [Alert with amber classes](../../playground/src/demos/audit-upstream/alert-colors.tsx#L12) | Its background matched a plain Alert in both modes. Light `#f5f5f5` and dark `#141414`. Adding `data-intent="warning"` in the DOM produced `#fff9f5` and `#4a1e04`, matching a warning Alert. | Keep stock source intact. Set the supported intent on the caller in the copied block. Automatic styling cannot infer warning semantics from an arbitrary color. |
| Status on custom markup with `data-slot="label"` | Under a dark skin and custom provider, the ordinary status rendered `#123456` on `#daffed`. The label rendered white on the same pale surface. Moving the class onto a child restored the intended ink and surface while preserving the parent slot. | **A partial override can make text hard to read.** [The unlayered field rule](../../theme/css/fields.css#L3) wins the foreground. Apply the class to a distinct custom child. Preserve slots required by the original component. |
| Live nested token update | Alert and status backgrounds and borders followed the custom values. Alert icon, status text and a success Toast selector probe inherited the same ink. Alert body and the sibling status outside the boundary retained their prior values. | Separate a local CSS binding change from a provider update. The latter is expected to reach every matching consumer. The Toast probe exercises markup only. |
| [Copied Chart](../../playground/src/demos/audit-upstream/chart-example-legend.tsx), link and invalid Input | Setting `--strokeWidthThick: 4px` changed both outlines to 4 px. Chart offset was −4 px, link offset +2 px. The [focused Input underline](../../theme/css/fields.css#L347) was also 4 px. | Share the width token. Let each selector own geometry. Do not promise that field width stays unchanged after a provider change. |
| Forced colors and responsive-only link | The link retained its solid 4 px outline with +2 px offset under forced colors. With only `md:fluent-focus` present, the browser showed a native 1 px outline at 767 px and a solid 2 px outline at 768 px. | Assert the escaped variant, absence of the bare class and behavior on both sides of the breakpoint. Computed geometry alone cannot certify visual accessibility. |
| Scope | The status outside the Fluent skin stayed transparent. An inner `data-skin="nova"` element still matched the outer Fluent ancestor. Removing the outer skin disabled the status treatment. | Use sibling roots for isolation. A nested boundary recomputes tokens, it does not cancel ancestor selectors. |

**Release implication.** Keep the two classes experimental until their supported markup, accessible contrast, visible focus under clipping and conflicts with existing selectors are covered. A status surface inside a generic label needs a positive example on an independent element as well as a negative collision test. Avoid a global specificity increase or a blanket rule for all labels.

### Cost and optimization

The tables use Node 22.20.0, Vite 8.4.2, Tailwind 4.3.5, Lightning CSS 1.33.0 and gzip level 9 / Brotli quality 11. All sizes are bytes. Chromium 148.0.7778.96 was used for interactive probes.

| App CSS, full UI scan | Minified | Gzip | Brotli | Δ gzip |
|---|---:|---:|---:|---:|
| Existing theme | 419,233 | 57,069 | 43,418 | 0 |
| Both definitions present, neither detected | 419,233 | 57,069 | 43,418 | 0 |
| Neither detected but one new scoped role added | 419,298 | 57,078 | 43,458 | +9 |
| Both used | 419,660 | 57,136 | 43,448 | +67 |
| Only the responsive focus class | 419,485 | 57,123 | 43,482 | +54 |

**The zero-cost contract has a precise boundary.** Reusing existing roles produced byte-identical CSS without utility candidates. One artificial alias in the always-shipped provider rule added 65 minified bytes even with no candidates. Keep a value used only by one utility inside its body when existing roles suffice. New unconditional declarations require an explicit cost review. The previous small fixture measured +87 gzip bytes for the same two classes. Both fixtures added 427 minified bytes. Compression depends on surrounding CSS, so a fixed +87 target is unsuitable for a different app.

| Distribution experiment | Source | Minified | Gzip | Brotli |
|---|---:|---:|---:|---:|
| Current | 189,956 | 159,807 | 23,999 | 19,968 |
| Status only | 190,182 | 160,012 | 24,041 | 20,011 |
| Focus only | 190,192 | 160,022 | 24,048 | 20,040 |
| Both | 190,418 | 160,227 | 24,091 | 20,083 |
| Both with base-36 fallback IDs | 189,904 | 159,713 | 24,054 | 20,138 |
| Both with a shorter `--nf-` prefix | 187,342 | 157,151 | 24,029 | 19,941 |
| Both with palette declarations sorted by shade | 190,418 | 160,227 | 24,331 | 19,804 |
| Stock plus 231 static color utilities instead of the two pilots | 217,874 | 186,339 | 25,897 | 21,445 |

The final four rows are **size-only counterfactuals**. They are in-memory transforms, without compatibility claims. The shorter prefix would require changing the fallback guards and auditing name collisions. It still misses gzip. Sorting by shade improves Brotli but worsens gzip. The catalog stress case exposes 77 private color roles for each of three properties and exceeds every budget. None of these alternatives justifies a public mapping change.

**Budget decision.** For the two custom classes in isolation, keep the [existing exclusive limits](../../theme/scripts/theme.test.mjs#L217) in force. Even a single class fails both compressed limits in isolation. For the pair, a reduction of at least **92 gzip and 84 Brotli bytes** is needed to pass both. Reducing the number of TypeScript files cannot achieve that. Seek savings in shipped CSS that preserve semantics, or approve a measured budget change separately. The earlier 25,000 / 21,000 proposal would leave 908 and 916 additional usable bytes above the pair. This review found no requirement for that much growth. This prototype cannot ship under the current limits. For the broader class migration, use the [separate staged budget](visual-variants.md#size-comparison). No limit changed.

## Scope, cascade and compatibility

**Activation.** Keep `[data-skin="fluent"]` as the root. Put `.dark` on the same element for standalone dark defaults. Recompute aliases on the skin and its descendant `.fui-FluentProvider` and `[data-token-boundary]` elements. Apply custom provider values to the boundary itself. Retain the [gallery accent contract](../../playground/scripts/generate-gallery-accents.ts). Render popups within the intended skin and provider, using the [existing portal destination](../../playground/src/PortalBoundary.tsx) where appropriate.

**Isolation.** The proposed selector matches a descendant of a Fluent root. A class on the outermost root does not match that selector. A nested root can itself be a descendant of another Fluent root. A sibling Nova subtree is isolated. An inner `data-skin="nova"` element under a Fluent ancestor does **not** create an exclusion boundary. Avoid promising that behavior. Use sibling roots and test portal destinations. Disabling a skin does not undo edits an installer made to the application's inline mappings.

**Precedence.** Use `:where` around the skin condition for optional utilities. Keep them in Tailwind's utility mechanism. Preserve existing Nova layering and rule order. Avoid competing utilities for the same property on a custom part. Class string order is an unreliable conflict policy. Check the final DOM after class merging and inspect the winning declaration. A false positive in an automatic selector belongs in that selector's regression suite.

**Detection.** Use complete class strings in scanned source, including literal maps for dynamic choices. Register additional source paths in the consuming app only when necessary. Do not safelist the entire catalog, add `@source inline` to the theme, apply the new classes from stock rules or scan library test fixtures. An occurrence in a scanned comment can trigger output. Test bare names first and a responsive variant separately. Only promise variants verified against the pinned compiler.

**Token stability.** Preserve all public `--fluent-*` aliases, semantic keys, scales, inline expressions and dashless registry keys. Private `--nova-*` and fallback IDs stay internal. A direct `var(--color-primary)` read can retain an outer value while `bg-primary` follows `--primary`. Of 53 inline names, 44 currently lack a same-name boundary declaration. The primary-color probe establishes only one divergence. Test each proposed change with nested providers before deciding whether to shadow additional names. Avoid mass renaming or emitting 44 extra declarations during this redesign.

## Intervention map

Paths point to existing files. Read each row as a change boundary and a minimum regression test.

| Requested change | First edit | Protect or verify |
|---|---|---|
| Upgrade the pinned Fluent release | [Package](../../theme/package.json), [catalog](../../theme/scripts/fluent-tokens.ts) | Diff keys, provider names, parsed sources, light/dark values, accents and typography before adjusting counts. Verify fallback uniqueness and gallery presets. |
| Change brand behavior | [Semantic and private roles](../../theme/scripts/tailwind.ts#L10) | First distinguish background, hover, pressed and focus. A brand background change can affect chart 1 and sidebar primary too. |
| Change spacing, radius, shadow or palette | [Scale definitions](../../theme/scripts/tailwind.ts#L152) | Check both axes, Nova fallback expressions, full shadow lists and palette anchors. Preserve numeric spacing and container widths. |
| Change provider recomputation or generated typography | [Theme renderer](../../theme/scripts/generate-theme.ts#L34) | Dark root, nested provider, portal, sibling Nova, all typography longhands, missing references and scope-aware cycles. |
| Convert visual attributes | [Migration matrix](visual-variants.md#attribute-decisions), [Playground API](../../playground/src/reference/fluent.ts) | Check role detection, compatibility with former callers, forwarding and parent selectors before release. |
| Fix Alert structure, Spinner or Toast | [feedback.css](../../theme/css/feedback.css) | Keep automatic and optional rules distinct. Check icon, multiline action, progress, reduced motion and forced colors. |
| Fix keyboard rules, slider, chart or divider | [focus.css](../../theme/css/focus.css) | Preserve invalid-state exclusions and order before fields. Check `:focus-visible`, `:focus-within`, clipped outlines and system colors. |
| Fix dates and range selection | [calendar.css](../../theme/css/calendar.css) | Selected, today, range ends, keyboard focus and forced colors. |
| Fix navigation and active indicators | [navigation.css](../../theme/css/navigation.css) | Keyboard navigation, disabled + active, orientation and RTL. Check sidebar interactions with actions. |
| Fix a dialog, sheet, card or layout utility | [surfaces.css](../../theme/css/surfaces.css) | Title clearance, directional padding and gap overrides. Retain the scoped `p-4`, `flex` and `grid` extensions. |
| Fix table geometry or interactions | [table.css](../../theme/css/table.css) | Density, nested menus, selected/hover/pressed precedence, sorting, checkbox width and keyboard navigation. |
| Fix Button, menu or sidebar behavior | [actions.css](../../theme/css/actions.css) | Check actual slot, size class, trigger composition, state value, bare unrelated ARIA roles and `px-2.5`. |
| Fix Input, Switch, OTP or field groups | [fields.css](../../theme/css/fields.css) | Check invalid plus disabled, thumb movement, field underline, grouping and the last position in the cascade. |
| Change status or focus values | [Typed roles](../../theme/scripts/tailwind.ts#L59) for a global decision. The owning family for a property choice. | List consumers first. Include Toast, fields, tables and sidebar where applicable. Mutate one provider value at a time. |
| Add a class for a copied control | App source first, then the owning CSS family if reusable | Apply only to the uncovered part. Check literal detection, zero-use cost, provider update and stock siblings. |
| Change install paths or inline aliases | [Registry generator](../../scripts/generate.mjs), [typed alias map](../../theme/scripts/tailwind.ts#L198) | Check both items, three stylesheet locations, offline archive, upgrade conflict and import order. |
| Explain a size regression | [Distribution test](../../theme/scripts/theme.test.mjs#L217) and isolated consumer builds | Separate distribution definitions, unconditional CSS and emitted app rules. Review the diff before changing any limit. |

### Diagnostics

Keep the existing `pnpm build:theme` and `pnpm --dir theme --silent report` commands and `node theme/scripts/generate-theme.ts --check`.

- **Build and check** cover the generated token sheet. A change to a handwritten family needs no token regeneration. Rebuild the registry for any shipped CSS change. Confirm the built item contents independently.
- **Report** lists typed mappings and fallback values. Use the actual entry graph to locate class definitions. Application usage is visible only in that application's build.
- **Errors** should identify file, selector, class and property. Extend the existing override guard with focused negative tests. Preserve checks for undeclared private references, role shadowing, installed file drift and unused roles.

| Symptom | Inspection order |
|---|---|
| No utility selector in production | Check the package version and imported sheet, literal candidate, scan path and a one-class production build. |
| Selector exists but has no effect | Check the actual node, skin ancestor, portal location, state, competing declarations and provider boundary. |
| Only a copied Button looks different | Compare the local import, slot, merged classes, enclosing trigger and computed values with the unchanged reference. |
| Wrong colors on both paths | Trace the report from shared role to provider. Inspect computed values on the nearest boundary and the target. |
| Only the registry consumer is stale | Compare installed files and import order, inline aliases, conflict decisions, generated metadata and embedded contents in that order. |
| Unused build grew | Look for scanned examples or comments, unconditional emitted declarations, duplicate imports and compiler version changes. |

## Release gates

1. **Baseline.** Preserve the [64 hash checks](../../playground/scripts/theme.test.mjs#L13). Check generated files before rebuilding. Correct the order shown in the [root](../../README.md#L69) and [package](../../theme/README.md#L69) guides during implementation. The actual order is `fluent.generated → feedback → calendar → navigation → surfaces → table → actions → focus → fields`, all with the `.css` extension.
2. **Diff.** Review typography, Alert intent migration and new custom utilities as separate changes. For the custom pair alone, allow two scoped top-level additions only. Keep public token names and all installation paths unchanged. Characterize existing `data-disabled="false"`, menu-role and label-slot collisions. Fix them independently with positive and negative controls. Block new regressions. Document a safe supported composition for each known collision before publishing.
3. **Application output.** Require byte equality with zero candidates for purely additive definitions that reuse roles. For an attribute migration, compare with the current cost of the same visual features and verify complete omission of unused utility rules. Compile single, combined, responsive-only, comment and dynamic-string cases against the real package. Prevent double registration by switching the experimental fixture to the shipped definitions when they land. Check both class emissions and computed values. Block a failing distribution budget.
4. **Interaction.** Promote the copied Alert, nested status, live provider, Chart, sibling and keyboard cases into project tests. Verify status contrast and visible focus manually at zoom and under clipping. Add a real provider with an open portal, forced colors, disabled and invalid states, reduced motion and RTL where relevant. The probes here do not certify accessibility, full browser coverage or all 64 rendered controls.
5. **Distribution.** Follow the [workspace sequence](../../.github/workflows/ci.yml). Keep the [public export](../../theme/package.json), ten CSS files, three licenses, two registry items and 15-file archive. A content-only edit can leave `registry.json` unchanged while both embedded items are stale. Run the [embedded-content check](../../scripts/check-registry.mjs). Compile equivalent minimal consumers through the archive and both registry paths. Inspect the app import and inline map separately after [upgrade checks](../../scripts/check-upgrade.mjs).
6. **Reversal.** Before public release, revert the affected family, generator output, caller examples and tests together and rebuild the registry. Once published, preserve class compatibility or follow a documented migration. No changes to installed stock controls are part of either procedure.

**Open product decisions.** Confirm which draft consumers need a migration period and which recurring custom uses merit public classes. Measure the actual candidate set before choosing a distribution budget.
