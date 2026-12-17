# Fluent theme engine for shadcn Base Nova

**Design proposal · 17 December 2026 · Baseline `61f2eac` · Awaiting review**

**Decision proposed.** Keep one CSS distribution. Generate automatic Base Nova declarations and optional Tailwind utilities from the same typed visual values. Let each output decide which properties to set. Keep the selectors, layout and interaction rules that depend on Nova markup in readable CSS.

**What changes for a consumer?** Existing screens need no edits. A developer who copies a shadcn block can add one class to an uncovered element. The package continues to work without a runtime library, a second import or edits to installed UI files.

| If you need to… | Start here |
|---|---|
| Decide whether the architecture is worth the cost | [Approaches](#approaches) |
| Understand what runs during a build | [Generation and compilation](#generation-and-compilation) |
| Follow a value from Fluent to a rendered element | [Two worked examples](#two-worked-examples) |
| Change a selector, state, token, class or installer | [Intervention map](#intervention-map) |
| Diagnose an incorrect result | [Diagnostics](#diagnostics) |
| Decide whether to ship | [Migration and release gates](#migration-and-release-gates) |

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
- A copied block composed entirely of local Nova controls needs zero new classes. The same block with a custom status needs one. A component with a single local exception can keep local CSS.
- The [64 pinned files](../../playground/src/demos/registry-install.json) stay byte-identical. No wrappers, new public role attributes, DOM inspection, upstream rewrites, vendor adapters or separate install profiles. Existing skin, provider, typography, intent, appearance and state attributes remain supported.
- The engine targets editable light DOM in the app's stylesheet scope. A real shadow root, a foreign iframe and an opaque third-party component do not follow from copying shadcn source. They are outside this design.
- Keep the existing public CSS export, two registry targets and activation rules. A shared role change must be traceable in both outputs. A Nova selector correction must never force an author to add a utility.
- Launch with two examples. A one-to-one utility catalog for 64 components or 467 tokens would multiply public commitments and make a stock control harder to upgrade.

## What exists today

| Source of truth | Responsibility today | Consequence for the redesign |
|---|---|---|
| [Fluent catalog](../../theme/scripts/fluent-tokens.ts) | Validates 459 web-theme keys and eight reference fallbacks. Shares matching light/dark defaults while preserving 20 independent accent names. | Keep one provider lookup per public alias. Sharing a fallback must never couple two provider overrides. |
| [Typed mappings](../../theme/scripts/tailwind.ts) | Maps 32 semantic colors, 85 private roles, scales, palette and 53 inline aliases. Reads the pinned Tailwind defaults for fallback fidelity. | Add a role only when an existing role cannot express the same meaning for a custom provider. |
| [Theme CLI](../../theme/scripts/generate-theme.ts) | Builds one file, [fluent.generated.css](../../theme/css/fluent.generated.css), with fallbacks, boundary variables, palette, Tailwind declarations and 17 typography rules. | Extract a deterministic renderer. Keep serialization order and the three CLI modes. Generation currently stops before the component CSS. |
| [CSS entry](../../theme/css/tailwind.css) | Loads that file followed by eight authored sheets. Four existing `@utility` definitions extend stock `px-2.5`, `p-4`, `flex` and `grid` for specific Nova markup. | Preserve those definitions and the import order. They are compatibility behavior even though Tailwind compiles them as utilities. |
| [Registry generator](../../scripts/generate.mjs) | Discovers files from entry imports and takes dashless `themeAliases` directly from the typed map. | Keep this independent path. Compare the produced aliases and embedded CSS with the package after generation. |
| [Playground](../../playground/src/index.css) | Imports the actual workspace export, supplies Nova values and selects source paths. | Use it for interaction tests. Use an isolated app for size attribution so demos do not trigger unused classes. |

**Two risks explain the design.** First, a slot can disappear at the call site while the component file still passes its hash check. In the baseline probe a large Button fell from 40 to 36 px. Conversely a bare `role="menuitem"` picked up a Nova hover rule. Second, 815 of 871 declarations in the eight sheets are unlayered, including custom properties. Adding a normal layered class cannot reliably undo an unlayered rule on the same property. Fix accidental matches in the owning CSS. The count measures exposure to cascade conflicts.

## Approaches

| Approach | What a maintainer edits | Advantage | Cost and disposition |
|---|---|---|---|
| Keep the token generator and handwrite both outputs | The same roles appear independently in Nova CSS and `@utility` bodies. | Smallest patch. The baseline experiment already demonstrates the consumer behavior. | Each author must maintain the mapping twice. Retain as the fallback if generation provides no measurable maintenance benefit. |
| **Generate selected declarations and complete utility definitions** | Two small typed definitions, native CSS containing the Nova selector context and a renderer per output. | A single decision about a visual value can feed both outputs. Specificity and interaction logic stay reviewable. | Adds source/output pairs and a build step when editing two sheets. Recommended for this request. |
| Generate all selectors, variants and utilities from a component schema | A model of slots, class combinations, media conditions, state precedence, animations and layout. | Central inventory of every rule. | Replicates CSS semantics for hundreds of rules and makes upstream changes harder to compare. Reject for the current scope. |

The choice is deliberately reversible. **If a binding merely repeats a token name without owning a shared decision, keep the token and skip the binding.** The two examples below share a set of status roles and an outline expression. Neither justifies a general-purpose style language.

### When generation earns its cost

Before moving either source sheet, compare a small in-memory renderer against the equivalent handwritten declarations in a disposable fixture. Count independent decisions that a maintainer must edit by hand. Count repeated references even if they occur in one file. Exclude regenerated outputs from edit counts and include them in the diff review.

| Controlled change | Handwritten reference | Required result from the proposed renderer |
|---|---|---|
| Point success edge at a different existing color role for this treatment only | Update Alert border color and status border independently. | Change one binding. Exactly those two references change. Leave the global role and Toast intact. |
| Substitute thin for thick in the shared outline width | Update the chart width, its matching inset magnitude and the link width. | Change one binding. The chart inset stays equal to the negative width. The link's outer offset stays 2 px. |
| Change only the status border width, then only the chart selector | One edit per independent change. | One edit each. Neither change alters the other target. |
| Change only a provider value | Zero source edits. | Zero source edits. This is already a benefit of CSS variables and earns no credit for generation. |

Proceed only if both shared changes become single edits, both local changes remain single edits, the generated diffs contain only the intended changes and the renderer needs no selector parser or additional source syntax beyond the two markers. Record the observed edit counts and fixture diffs in the implementation review. If the check fails, keep the native sheets and handwrite the two definitions using the same roles and behavior tests. This gate avoids committing to two additional source files on the strength of the byte benchmark alone.

## Generation and compilation

```mermaid
flowchart TD
  F["Pinned Fluent themes and references"] --> C["Validated token catalog"]
  T["Pinned Tailwind defaults"] --> M["Semantic mappings and private roles"]
  C --> M
  M --> B["Boundary CSS and Tailwind aliases"]
  M --> V["Shared status and focus values"]
  V --> N["Nova declarations"]
  V --> U["Scoped utility definitions"]
  S["Authored Nova selectors and states"] --> A["Assemble feedback.css and focus.css"]
  N --> A
  U --> A
  A --> E["Existing tailwind.css import graph"]
  B --> E
  H["Six unchanged CSS families"] --> E
  E --> P["Package export"]
  E --> R["Both registry items"]
  M -->|inline aliases| R
  P --> W["Application Tailwind build"]
  R --> W
  X["Detected class names in app sources"] --> W
  W --> D["Browser cascade and provider values"]
```

**Three different decisions happen at three different times.**

1. The repository build writes scoped CSS, including definitions for every supported optional class. It has no knowledge of the consuming application's source. It must preserve automatic Nova behavior with zero `fluent-*` candidates.
2. The application build chooses which registered utilities to emit. Ordinary Nova selectors and public aliases remain part of the baseline. Existing extensions of stock classes still follow their own candidates. The [Tailwind utility documentation](https://tailwindcss.com/docs/adding-custom-styles#adding-custom-utilities) and [source detection rules](https://tailwindcss.com/docs/detecting-classes-in-source-files) describe these mechanisms. Pin acceptance to the installed compiler.
3. The browser resolves the active skin, provider variables, matched state and winning declaration. Changing the provider at runtime must update both paths without recompiling. A compiled utility can be present in the stylesheet and inactive on the current element.

### Proposed ownership

All new paths below are relative to the repository root. Keep the current Node and TypeScript toolchain. No new runtime or build dependency is required.

| File | Ownership and interface |
|---|---|
| `theme/scripts/fluent-tokens.ts` | Retain catalog validation, accent identity and fallback ownership. No dependency on CSS selectors or utilities. |
| `theme/scripts/tailwind.ts` | Retain the current exports, provider mappings and Tailwind scales. Remain importable by the registry without running the CLI or writing files. |
| `theme/scripts/render-tokens.ts` · new | Move the current serialization into one function returning the token CSS and existing report fields. It knows neither utility names nor component slots. |
| `theme/scripts/treatments.ts` · new | Define only the shared values, the two Nova declaration lists and the two optional utility bodies. Use explicit functions and typed keys. No selector inference or token-to-class loop. |
| `theme/src/feedback.css` and `theme/src/focus.css` · new | Source for these two sheets. Own the current selectors, order, nesting, state and media conditions. Two insertion points are specified below. These sources stay outside the packed CSS directory. |
| `theme/scripts/generate-theme.ts` | Remain the CLI. Assemble and validate all three generated files in memory, then check, report or write them. Keep assembly local until another family needs it. |
| `theme/css/fluent.generated.css`, `theme/css/feedback.css` and `theme/css/focus.css` | Generated and checked in. Preserve these exact paths. Identify the editable source in contributor docs and stale-file errors. Never read a previous generated file as an input to rendering. |
| `theme/css/{calendar,navigation,surfaces,table,actions,fields}.css` | Continue editing these six sheets directly. Move a family to `theme/src` only when a concrete shared declaration requires generation there. |
| `theme/css/tailwind.css` | Continue editing the import list by hand. Keep each sheet reachable exactly once, with no secondary imports. |

**Why only two source copies?** Moving all eight sheets would create six pairs with no transformation. Moving none would require rewriting generated regions in files that contributors also edit. The proposal pays the cost of two generated diffs to avoid reading and overwriting a source file in the same step. Keep `pnpm build:theme` in the edit loop for these two families. Direct edits to the other six keep the current Playground workflow.

### Data contract and assembly

Use ordinary TypeScript objects and functions. This is the complete initial vocabulary.

| Input | Constraint | Binding |
|---|---|---|
| Private role | A key of `typeof overrideTokens`. Accept only color roles for status and focus ink, checked against the mapped Fluent token type. | Render as a scoped `var(--nova-…)` reference. |
| Stroke | `--stroke-thin` or `--stroke-thick`. Validate that both the default and boundary mappings exist. | Render as the existing variable. A custom provider may change its width. |
| Status values | `surface = success`, `ink = success-foreground`, `edge = success-border`. | One immutable triple. Both renderers take it as input. |
| Focus values | `width = --stroke-thick` and `ink = focus-outline`. | Build the solid outline expression once. Each target chooses its own offset. |
| Output | Family, unique internal ID, ordered declaration pairs for the Nova insertion, complete public utility name and scoped nested rule. | The two output functions consume the same values. Only the utility function handles the public class name. |

An internal ID is a build detail. Do not expose it through class names, custom properties, data attributes or registry metadata. Keep order explicit. Do not sort declarations or deduplicate by property because fallback order and shorthand interactions can matter.

**Assembly contract**

1. Read the two source sheets as UTF-8 with LF line endings. Replace the three existing declarations inside the success branch of the Alert with a standalone `/* emit: alert-success */` line. In the chart surface keyboard-focus rule replace the outline and outline-offset declarations with `/* emit: chart-outline */`. The chart renderer derives the inset from the shared width. These are build-time comments in source. Neither reaches the shipped files.
2. Require exactly one whole-line marker of each expected name in its assigned file. Reject duplicates, unknown markers, missing markers and unexpanded markers. Insert ordinary declarations in their original order with the marker's indentation. No parameter parsing, branching, selector rewriting or CSS reformatting. The family owns the selector and the surrounding braces.
3. For each family, append its optional definition at top level after the original final newline, separated by one blank line. Use a single trailing newline. Keep the existing `@utility` extensions untouched. Public names must be unique, match `^fluent-[a-z0-9]+(?:-[a-z0-9]+)*$` and have an explicit entry. Reject dependencies on other optional classes.
4. Check the actual parent selectors of the inserted declarations in the resulting CSS in independent PostCSS tests. A marker moved to the wrong rule can pass a text count. Confirm the old declarations have disappeared from the source and occur exactly once in the intended output branch. Assert unchanged siblings, order and enclosing media conditions.
5. Assemble an ordered list of output path, text and producing input paths. Validate the entire list before opening any output for writing. Build, check and report use this same list. Restrict writes to the three listed destinations. Write only changed files. For write failures, report the path and fail the command. Do not run registry generation after a failed theme build. A fresh build repairs partial writes.

There is no public switch for disabling either path at generation time. A test may call the pure family renderer before appending utilities to prove exact reproduction of the baseline.

## Two worked examples

### Success in an Alert and a custom label

Follow the existing [Alert source](../../playground/src/components/ui/alert.tsx) and [success branch](../../theme/css/feedback.css#L208). Nova supplies `border` and a text style. The surrounding theme rule already sets body text, layout, icon placement and title weight. Preserve that division.

| Role | Provider property through its public alias | Automatic Alert | Optional status |
|---|---|---|---|
| `success` | `--colorStatusSuccessBackground1` | Background | Background |
| `success-border` | `--colorStatusSuccessBorder1` | Border color only | Border color in a full thin solid border |
| `success-foreground` | `--colorStatusSuccessForeground1` | Icon variable only | Text color |

For example, the provider value or light/dark fallback feeds `--fluent-colorStatusSuccessBackground1`, then `--nova-success`, then both backgrounds. The generated excerpts should look like this.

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

**What must stay different.** The Alert body keeps `var(--foreground)`, the existing SVG selector reads the icon variable and the utility adds a border that can change dimensions. Avoid applying the utility to an Alert. [Toast](../../theme/css/feedback.css#L157) consumes only success ink. Keep it independent. A warning treatment would need an explicit icon decision because the current Alert uses `warning-icon` and the foreground role is distinct.

**Acceptance probe.** Render an Alert with an icon, title, action and description beside a span and a stock Button. Override only the success background on an inner token boundary. Both backgrounds must follow it. Change only the success foreground next. Verify the Alert icon and span text change while body text stays constant. Check border widths, multiline layout, a sibling outside the skin and an unrelated toast.

### Keyboard focus on a chart and a link

The [chart surface](../../theme/css/focus.css#L5) already shares the thick stroke and focus color with other rules. Use the existing chart as the first automatic target. It is an example of a genuine difference between targets.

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

1. Reproduce the gap on an editable element in at least two uses, or document a specific accessibility requirement. Try a stock component, supported prop, semantic utility and existing scale first.
2. If only Nova has the problem, fix its owning rule. If only custom markup needs the effect, a utility may consume an existing role without creating a matching Nova rule. Append such a utility to a generated family that owns the effect. Introduce a new generated family only if there is no suitable owner. Keep its original CSS as the source, without a marker until there is an actual shared declaration.
3. Share a value only when meaning, provider override and state agree. Independently define properties, selectors and layout. Avoid projecting a full component onto arbitrary DOM. Avoid creating a public class for each private role.
4. Record the approved name, affected properties, skin requirements, known conflicts, measured cost and accessible examples. Treat removal or renaming of a released class as a public compatibility change. A temporary old name, if required, must compile on its own and be tested in isolation.

## Scope, cascade and compatibility

**Activation.** Keep `[data-skin="fluent"]` as the root. Put `.dark` on the same element for standalone dark defaults. Recompute aliases on the skin and its descendant `.fui-FluentProvider` and `[data-token-boundary]` elements. Apply custom provider values to the boundary itself. Retain the [gallery accent contract](../../playground/scripts/generate-gallery-accents.ts). Render popups within the intended skin and provider, using the [existing portal destination](../../playground/src/PortalBoundary.tsx) where appropriate.

**Isolation.** The proposed selector matches a descendant of a Fluent root. Putting the class on the root itself does not activate it. A sibling Nova subtree is isolated. An inner `data-skin="nova"` element under a Fluent ancestor does **not** create an exclusion boundary. Avoid promising that behavior. Use sibling roots and test portal destinations. Disabling a skin does not undo edits an installer made to the application's inline mappings.

**Precedence.** Use `:where` around the skin condition for optional utilities. Keep them in Tailwind's utility mechanism. Preserve existing Nova layering and rule order. Avoid competing utilities for the same property on a custom part. Class string order is an unreliable conflict policy. Check the final DOM after class merging and inspect the winning declaration. A false positive in an automatic selector belongs in that selector's regression suite.

**Detection.** Use complete class strings in scanned source, including literal maps for dynamic choices. Register additional source paths in the consuming app only when necessary. Do not safelist the entire catalog, add `@source inline` to the theme, apply the new classes from stock rules or scan library test fixtures. An occurrence in a scanned comment can trigger output. Test bare names first and a responsive variant separately. Only promise variants verified against the pinned compiler.

**Token stability.** Preserve all public `--fluent-*` aliases, semantic keys, scales, inline expressions and dashless registry keys. Private `--nova-*` and fallback IDs stay internal. A direct `var(--color-primary)` read can retain an outer value while `bg-primary` follows `--primary`. Of 53 inline names, 44 currently lack a same-name boundary declaration. The primary-color probe establishes only one divergence. Test each proposed change with nested providers before deciding whether to shadow additional names. Avoid mass renaming or emitting 44 extra declarations during this redesign.

## Intervention map

Paths under `theme/src` and the new scripts describe the target state. Links point to the baseline. Read each row as a change boundary and a minimum regression test.

| Requested change | First edit | Protect or verify |
|---|---|---|
| Upgrade the pinned Fluent release | [Package](../../theme/package.json), [catalog](../../theme/scripts/fluent-tokens.ts) | Diff keys, provider names, parsed sources, light/dark values, accents and typography before adjusting counts. Verify fallback uniqueness and gallery presets. |
| Change brand behavior | [Semantic and private roles](../../theme/scripts/tailwind.ts#L10) | First distinguish background, hover, pressed and focus. A brand background change can affect chart 1 and sidebar primary too. |
| Change spacing, radius, shadow or palette | [Scale definitions](../../theme/scripts/tailwind.ts#L152) | Check both axes, Nova fallback expressions, full shadow lists and palette anchors. Preserve numeric spacing and container widths. |
| Change provider recomputation or generated typography | `render-tokens.ts`, extracted from the [current renderer](../../theme/scripts/generate-theme.ts#L34) | Dark root, nested provider, portal, sibling Nova, all typography longhands, missing references and scope-aware cycles. |
| Fix Alert structure, Spinner or Toast | `theme/src/feedback.css`, currently [feedback.css](../../theme/css/feedback.css) | Keep status binding in place. Check icon, multiline action, progress, reduced motion and forced colors. |
| Fix keyboard rules, slider, chart or divider | `theme/src/focus.css`, currently [focus.css](../../theme/css/focus.css) | Preserve invalid-state exclusions and order before fields. Check `:focus-visible`, `:focus-within`, clipped outlines and system colors. |
| Fix dates and range selection | [calendar.css](../../theme/css/calendar.css) | Selected, today, range ends, keyboard focus and forced colors. |
| Fix navigation and active indicators | [navigation.css](../../theme/css/navigation.css) | Keyboard navigation, disabled + active, orientation and RTL. Check sidebar interactions with actions. |
| Fix a dialog, sheet, card or layout utility | [surfaces.css](../../theme/css/surfaces.css) | Title clearance, directional padding and gap overrides. Retain the scoped `p-4`, `flex` and `grid` extensions. |
| Fix table geometry or interactions | [table.css](../../theme/css/table.css) | Density, nested menus, selected/hover/pressed precedence, sorting, checkbox width and keyboard navigation. |
| Fix Button, menu or sidebar behavior | [actions.css](../../theme/css/actions.css) | Check actual slot, size class, trigger composition, state value, bare unrelated ARIA roles and `px-2.5`. |
| Fix Input, Switch, OTP or field groups | [fields.css](../../theme/css/fields.css) | Check invalid plus disabled, thumb movement, field underline, grouping and the last position in the cascade. |
| Change a shared status or focus decision | `treatments.ts` | Review both family outputs. Independently test differences, then mutate one provider value at a time. |
| Add a class for a copied control | App source first, then `treatments.ts` if reusable | Apply only to the uncovered part. Check literal detection, zero-use cost, provider update and stock siblings. |
| Change install paths or inline aliases | [Registry generator](../../scripts/generate.mjs), [typed alias map](../../theme/scripts/tailwind.ts#L198) | Check both items, three stylesheet locations, offline archive, upgrade conflict and import order. |
| Explain a size regression | [Distribution test](../../theme/scripts/theme.test.mjs#L217) and isolated consumer builds | Separate distribution definitions, unconditional CSS and emitted app rules. Review the diff before changing any limit. |

### Diagnostics

Keep the existing `pnpm build:theme` and `pnpm --dir theme --silent report` commands and `node theme/scripts/generate-theme.ts --check`.

- **Build** validates then writes reproducible output. No timestamps, absolute paths or filesystem-dependent ordering. The order of fallbacks, grouped aliases and color expressions is significant for compression.
- **Check** compares all three files byte for byte without writing. List all stale or missing paths, their editable sources and the regeneration command. A changed input must be detectable before a build repairs stale output.
- **Report** emits JSON on stdout and writes no files. Preserve the existing `aliases`, `semanticTokens`, `overrideTokens`, `radius`, `shadows`, `defaults`, `tailwindTokens` and `palette` fields. Add `themeAliases` and an `outputs` array with relative paths, source files, byte counts and each binding's ID, role keys, automatic target, utility name and properties. Derive these from rendering inputs. Label counts as definition bytes. A report cannot infer application usage.
- **Errors** identify the family, input, binding and invalid value where available. For example, a missing success marker should name `theme/src/feedback.css` and `alert-success`. A duplicate class should name both owners. Reject raw provider reads and unresolved private references in both output paths. Continue allowing provider references inside the token renderer.

| Symptom | Inspection order |
|---|---|
| No utility selector in production | Check the package version and imported sheet, literal candidate, scan path and a one-class production build. |
| Selector exists but has no effect | Check the actual node, skin ancestor, portal location, state, competing declarations and provider boundary. |
| Only a copied Button looks different | Compare the local import, slot, merged classes, enclosing trigger and computed values with the unchanged reference. |
| Wrong colors on both paths | Trace the report from shared role to provider. Inspect computed values on the nearest boundary and the target. |
| Only the registry consumer is stale | Compare installed files and import order, inline aliases, conflict decisions, generated metadata and embedded contents in that order. |
| Unused build grew | Look for scanned examples or comments, unconditional emitted declarations, duplicate imports and compiler version changes. |

## Migration and release gates

Each gate describes a reviewable state. Keep selector fixes, changes to public names and budget decisions independently reversible.

### 1. Establish a reference before changing ownership

- Capture the checked-in sheets at `61f2eac` and the exact installed dependency versions. Compare generated artifacts before rebuilding. Preserve the [hash test](../../playground/scripts/theme.test.mjs#L13). Keep the 64 pinned file checks independent of browser coverage.
- Correct the import order in the [root](../../README.md#L69) and [package](../../theme/README.md#L69) upgrade guides during implementation. Derive or test their sequence against the entry. The actual order is `fluent.generated → feedback → calendar → navigation → surfaces → table → actions → focus → fields`, all with the `.css` extension.
- Lock down the diagnostic examples. An enabled Button carrying `data-disabled="false"` can look disabled. A generic label slot can suppress a custom weight. A bare menu item can attract stock hover styling. Keep these observations separate from desired behavior. Review them as individual compatibility fixes with positive and negative cases.
- Run the [maintenance comparison](#when-generation-earns-its-cost) before changing any checked-in source path.

**Release boundary.** The three pre-existing selector issues require characterization tests for this migration. Their fixes are separate changes and do not block the first release if the new paths preserve the reference behavior and introduce no collisions. Any new mismatch blocks release. If a fix lands first, pin the updated commit and remeasure before attempting equivalence. If a fix follows, update its characterization test to assert the intended behavior in the same change.

### 2. Establish equivalence

Extract token rendering and move the two authored sheets. Render the automatic declarations before enabling the optional definitions. Require byte equality for all ten CSS files, identical registry metadata and unchanged installed aliases. Run the existing suite. Reject broad formatting changes, selector moves and layer changes. Roll back by restoring the original files and CLI together.

### 3. Prove the two paths independently

Generate the two top-level definitions. The only initial distribution CSS diff should be those two additions. The token file and the six untouched families stay identical. Compare the source before each appended block with the reference. Guard against duplicate utility output and hidden unscoped selectors.

| Verification | Required evidence |
|---|---|
| Generation | Repeated builds give identical bytes. Missing, duplicate, misplaced and unknown markers, unknown roles, malformed names, duplicate names and stale output each fail a targeted test. Check and report leave files unchanged. |
| Token validation | Existing catalog checks, alias keys and values, private-role coverage, type checks, scoped reference cycles and independent provider overrides. Keep the [override guard](../../theme/scripts/theme.test.mjs#L367) active on `feedback.css` and `focus.css` after they become generated. |
| Consumer builds | Compare the original with registered/unused, each class alone, both, concatenation and a comment. Add one responsive-only candidate and verify its condition. Use actual package output and the same app fixture, scan root and compiler. Remove any experimental injected CSS for the real package test. |
| Browser | Run the two worked examples with light, dark, nested custom provider, Fluent off and sibling roots. Exercise live updates with an open portal, keyboard, disabled/invalid states, forced colors, reduced motion, RTL and zoom where relevant. Include a plain custom control and a copied block using the same stock controls. |
| Negative controls | Stock Button dimensions and fill remain unchanged after adding classes next to it. An unrelated element outside the skin stays unchanged. A renamed slot is not silently repaired by a new global rule. |
| Installation | Exercise [real CLI fixtures](../../scripts/install.test.mjs) for both registry names and all three supported app paths. Compare all managed files and 53 inline expressions. Compile one minimal consumer through each install route, including the offline package. Compare matched styles under equivalent app defaults. |

**Cost evidence at the baseline.** The previous isolated prototype registered the same two utility bodies in an app and separately modeled their insertion in the two distributed sheets. The generator still needs to reproduce these results. The original fixture compared a copied Button with a local one. The Alert and chart checks above are new acceptance criteria.

| Bytes | Baseline | Prototype | Decision |
|---|---:|---:|---|
| Consumer gzip with no candidates | 30,089 | 30,089 | Require byte equality of the complete compiled CSS. |
| Consumer gzip with both candidates | 30,089 | 30,176 | Reproduce and explain any change from +87. Also check each class alone. |
| Distribution source | 189,956 | 190,418 | Keep below 200,000. |
| Distribution minified | 159,807 | 160,227 | Keep below 175,000. |
| Distribution gzip | 23,999 | 24,091 | Existing exclusive limit 24,000. |
| Distribution Brotli | 19,968 | 20,083 | Existing exclusive limit 20,000. |

The old compressed limits reject the pilot. Measure again with the real generated files and the pinned compression settings. Prefer a behavior-preserving saving if it is straightforward. Otherwise propose exclusive ceilings of 25,000 gzip and 21,000 Brotli in a separate reviewed change to the test and contributor guide. Keep the other two ceilings. Block publication while either active limit fails. A zero-use result applies to these definitions with existing roles. A future new boundary variable can add unconditional bytes and needs its own review.

### 4. Verify distribution and maintainability

- Keep [the public export](../../theme/package.json), the ten CSS files, three licenses, two registry items and 15-file archive. The registry follows the existing imports. A content-only CSS change can leave `registry.json` identical while requiring a rebuild of both embedded item files. Run the [embedded-content check](../../scripts/check-registry.mjs) after rebuilding.
- A successful upgrade command may leave old files after a conflict. [The upgrade checker](../../scripts/check-upgrade.mjs) covers managed files only. Inspect the app import and inline map separately. Preserve local modifications during review.
- Update [contributor instructions](../../CONTRIBUTING.md), [Playground editing guidance](../../playground/README.md#L161) and both installation guides. Document the two new source locations, exact regeneration command and which paths remain directly editable. Keep copyable examples outside the measured app's scan path.
- Follow the [workspace sequence](../../.github/workflows/ci.yml) with project tests and type checking before regeneration, build at the Pages base path, archive verification, Chromium tests and a clean generated diff. Preserve the old CSS reference during comparison. The first release requires proof from the generated product, independent of the audit script.
- **Rollback.** Before public release, disable the two append operations in source and regenerate both sheets together. Preserve automatic output. After release, treat removal of a published class as a compatibility change. Revert to a known-good complete package and its matching registry artifacts if a release must be withdrawn.

### What remains a maintainer decision

The proposed file split, build-time markers, first two public class names and compressed ceilings are design choices for review. The builder can choose helper names, test file boundaries and fixture organization. Preserve the observable contracts above. The next expansion requires evidence of a recurring uncovered part, a named owner and measured incremental cost. Stop after the two examples if the rest of the catalog already works through composition.
