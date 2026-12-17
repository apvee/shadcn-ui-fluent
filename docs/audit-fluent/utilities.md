# Styling the parts Base Nova does not cover

[Audit overview](README.md) · [Measured results](measurements.md) · [Class model](class-model.mjs)

**Treat copied shadcn source like any other code you own.** Inspect the rendered parts once. A local `Button` inside a copied block already receives the theme's CSS. An extra status label beside it might need a Fluent color treatment. Only that label needs a new class.

## Decide at the element level

| What you find | What to do |
|---|---|
| An existing Base Nova control | Keep its component file, classes and slots intact. Use its supported props. |
| A copied block composed entirely of Nova controls | Leave the block alone when the defaults work. Check where popups mount. |
| Custom layout, text or a plain surface | Try `flex`, `gap-2`, `text-muted-foreground`, `bg-card` or `shadow-md` first. These already use the app's scales. |
| A custom element missing a reusable Fluent treatment | Add a single `fluent-*` utility to the element that paints the missing style. |
| A stock control that looks wrong | Reproduce it with the original component. Fix the automatic CSS or restore the expected composition in the calling code. |
| A local style needed in one screen | Keep it local until another use justifies a public utility. |

Prefer the stock component when it already does the job. A copied file can import local controls, declare its own elements, or do both. The same rule applies in all three cases.

## One mixed example

The two `fluent-*` names below are **prototypes** in [pilot.css](pilot.css). The current package does not export them. The example assumes an ancestor with `className="fluent"`.

```tsx
import { Button } from "@/components/ui/button"

export function SaveActions() {
  return (
    <div className="flex items-center gap-2">
      <Button>Save</Button>
      <span className="rounded-sm px-2 text-sm fluent-status-success">
        Saved
      </span>
      <a href="#details" className="underline fluent-focus">
        Details
      </a>
    </div>
  )
}
```

The Button gets its surface, state colors, font and geometry automatically. Tailwind handles layout and spacing. The status utility owns three related colors. The focus utility draws a keyboard outline on an ordinary link. Deleting those two class names should have no effect on Button. For a copied block with the same elements, make exactly the same change in that block.

Keep the status text meaningful when colors are unavailable. Use native buttons and links for their behavior. A focus style cannot make a `div` keyboard accessible. Use actual state and ARIA attributes where the interaction requires them. There is no new `data-fluent` role system.

## Where compiler optimization applies

The [class contract](visual-variants.md) lists 17 generated text utilities alongside the two prototypes below. Literal names let Tailwind emit the used subset. The 13 native modifiers stay in the CSS graph. They require the right stock markup. For example, `fluent-intent-success` matches an Alert, while `fluent-status-success` applies directly to an independent element. A bare `div` does not become an Alert by adding its modifier.

The supported case is editable source in the app DOM. For a real shadow root, evaluate stylesheet installation inside that root separately. An ancestor selector from the page cannot reach its internal elements. The copied shadcn source covered here needs no shadow-root integration.

## Two pilot utilities

```css
@utility fluent-status-success {
  :where(.fluent) & {
    background-color: var(--nova-success);
    color: var(--nova-success-foreground);
    border: var(--stroke-thin) solid var(--nova-success-border);
  }
}

@utility fluent-focus {
  :where(.fluent) &:focus-visible {
    outline: var(--stroke-thick) solid var(--nova-focus-outline);
    outline-offset: 2px;
    @media (forced-colors: active) { outline-color: Highlight; }
  }
}
```

The theme would implement both classes with its existing private roles to satisfy the [override guard](../../theme/scripts/theme.test.mjs#L367). Applications would use only the class names. Both apply to descendants of the active skin. A sibling Nova section keeps its own styling. The first example sets a border, which can change dimensions. Apply it to a custom status surface that owns that border. The second can be clipped by an ancestor with hidden overflow. Check that the outline remains visible. Test intent contrast, forced colors and zoom before publishing either class.

**Where to put future definitions.** Keep the [single theme entry](../../theme/css/tailwind.css). The pilot targets [feedback.css](../../theme/css/feedback.css) and [focus.css](../../theme/css/focus.css). Keep both sheets directly editable. The [architecture review](engine-design.md) explains why the generator should own shared values while each stylesheet owns property choices. Preserve the current source hash checks.

## Four rules for adding another utility

1. **Show the missing effect.** Include a minimal component or copied block that cannot express it with the existing control, semantic classes or supported visual classes. Useful candidates include a coherent warning surface and focus treatment for a custom selectable row.
2. **Own the smallest set of properties.** Keep grid layout, width, density and padding in app code unless the treatment depends on those properties. Avoid a parallel class for every Nova control and variant. Use existing [public tokens](tokens.md) before introducing a new name.
3. **Make usage discoverable.** Tailwind scans text. Write complete class names in the scanned TSX. Use a small map of literal values for dynamic choices. The compiler can emit every entry in that map. Avoid string interpolation such as `"fluent-" + kind`. If copied source falls outside the app's scan path, register that source directory once. [Tailwind source detection](https://tailwindcss.com/docs/detecting-classes-in-source-files)
4. **Prove isolation.** Compare builds with zero, one and several uses. Check emitted selectors and computed styles. A class in a comment can trigger compilation. Ordinary selectors in `@layer components` do not get the same on-demand treatment as [registered utilities](https://tailwindcss.com/docs/adding-custom-styles#adding-custom-utilities). Keep this audit and test fixtures outside the consumer scan path.

## Proposed visual variants on stock controls

For an Alert, the proposed spelling is `<Alert className="fluent-intent-warning">` while independent text can use `fluent-type-caption-1`. The current checkout still uses attributes. See the [migration study](visual-variants.md) for what the compiler can omit, why intent selectors stay in the Alert rule and how to select literal names at runtime. Stock component source stays unchanged.

## Two failure cases in copied source

- A [copied Alert](../../playground/src/demos/audit-upstream/alert-colors.tsx) relies on amber utility classes to express a warning. Fluent gives it the neutral background in both modes. Use `className="fluent-intent-warning"` on the Alert in the proposed design. For the current package use `data-intent="warning"`. The installed control stays intact.
- A custom status that also carries `data-slot="label"` can get the field label's text color. Under a dark skin this produced white on a pale green background. Keep the slot on the parent and put the status class on its own child. [See the measured examples](engine-design.md#evidence-from-the-earlier-interaction-study).

## Troubleshooting order

- **No rule in the built CSS.** Verify that the utility has been implemented and imported, its complete name occurs in a scanned file and the CSS passed through Tailwind.
- **Rule present but inactive.** Inspect the actual DOM node. Check the Fluent ancestor, the active provider and whether a popup moved outside either. See [the existing portal helper](../../playground/src/PortalBoundary.tsx).
- **Rule matched but lost.** Inspect unlayered overrides, inline styles and class merging. A generic slot or role can already match a Nova rule. Narrow that rule in the theme, with a regression test, instead of increasing specificity in every copied block.
- **Nova control lost part of its appearance.** Check whether the calling code replaced its slot or used `buttonVariants` on a different element. A trigger can intentionally control its geometry. Decide whether the stock component fits before adding CSS.
- **Custom color stayed on Nova.** Prefer `bg-primary` or `var(--primary)`. Direct reads of `--color-primary` can resolve at an outer scope, as shown in the [browser probe](measurements.md).
