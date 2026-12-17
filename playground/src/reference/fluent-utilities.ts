type Treatment = {
  name: string;
  family: string;
  target: string;
  properties: string;
  states: string;
  compatible: string;
  limitations: string;
  example: string;
};

const surface = {
  family: "Surface", target: "Panel", properties: "Background and text color",
  states: "Links inherit the paired color. Give them an underline and a local focus outline.",
  compatible: "Padding, radius and elevation",
  limitations: "Avoid a second text color. Restore both colors on nested neutral panels.",
};

const foreground = {
  family: "Foreground", target: "Text or icon", properties: "Color only",
  states: "Icons using currentColor follow the text.",
  compatible: "One text role on a background, card or popover",
  limitations: "Avoid paired surfaces and interactive rows. Check contrast again after provider changes.",
};

const status = {
  family: "Status", target: "Visible status label", properties: "Background, text and thin solid border",
  states: "Keeps its own fill when the parent row changes state.",
  compatible: "Padding, radius and one text role",
  limitations: "Keep the text visible. Omit other border, surface and color treatments.",
};

const action = {
  family: "Action", target: "Native button", properties: "Background and text color",
  states: 'Disabled wins over press, hover and persistent state. Use aria-pressed or aria-selected for toggles or selection. Only aria-current="page" and aria-current="location" receive current styling.',
  compatible: "One focus outline, a border with width and a text role",
  limitations: "Keep a visible selection marker. Expansion alone has no selection style. Avoid stock menu items.",
};

const focus = {
  family: "Focus", target: "Focusable element", properties: "Outline and offset",
  states: "Appears on focus-visible and uses Highlight in forced colors.",
  compatible: "A link or interactive button on a neutral surface",
  limitations: "Apply one focus class. For hidden inputs use has-[:focus-visible] on a visible label.",
};

const toggle = `import { useState } from "react"

export function PinReport() {
  const [pinned, setPinned] = useState(false)
  return (
    <button type="button" aria-pressed={pinned}
      onClick={() => setPinned(!pinned)}
      className="fluent-interactive fluent-border-interactive border fluent-focus-inset fluent-type-caption-1 rounded-md px-3 py-2">
      {pinned && <span aria-hidden="true">✓ </span>}Pin report
    </button>
  )
}`;

export const customUtilities = [
  {
    ...surface, name: "fluent-surface-inverted", target: "High contrast callout",
    example: `<aside className="fluent-surface-inverted rounded-lg p-4">
  Export complete. <a href="/files" className="underline focus-visible:outline-2 focus-visible:outline-current focus-visible:outline-offset-2">View files</a>
</aside>`,
  },
  {
    ...surface, name: "fluent-surface-brand-subtle", target: "Highlighted summary",
    example: '<aside className="fluent-surface-brand-subtle rounded-lg p-4">3 files ready for review</aside>',
  },
  {
    ...foreground, name: "fluent-foreground-brand",
    example: '<strong className="fluent-foreground-brand">8 GB available</strong>',
  },
  {
    ...foreground, name: "fluent-foreground-success",
    example: '<span className="fluent-foreground-success">Saved</span>',
  },
  {
    ...foreground, name: "fluent-foreground-warning",
    example: '<span className="fluent-type-caption-1 fluent-foreground-warning">Needs action</span>',
  },
  {
    ...foreground, name: "fluent-foreground-error", target: "Error status",
    example: '<span className="fluent-foreground-error">Failed to send</span>',
  },
  {
    ...foreground, name: "fluent-foreground-invalid", target: "Validation message",
    states: "Set aria-invalid on the control and connect its message with aria-describedby.",
    example: `<div>
  <label htmlFor="email">Email</label>
  <input id="email" type="email" aria-invalid="true" aria-describedby="email-error" />
  <p id="email-error" className="fluent-foreground-invalid">Enter a valid address.</p>
</div>`,
  },
  {
    family: "Border", name: "fluent-border-subtle", target: "Decorative edge", properties: "Border color",
    states: "Stays constant on hover.", compatible: "An explicit width such as border",
    limitations: "A decorative line may have insufficient contrast to identify a required control.",
    example: '<aside className="border fluent-border-subtle rounded-lg p-4">Last saved yesterday</aside>',
  },
  {
    ...action, family: "Border", name: "fluent-border-interactive", properties: "Border color",
    compatible: "A border width and one interactive fill", example: toggle,
  },
  {
    ...status, name: "fluent-status-success",
    example: '<span className="fluent-status-success rounded-sm px-1">Saved</span>',
  },
  {
    ...status, name: "fluent-status-warning",
    example: '<span className="fluent-status-warning rounded-sm px-1">Expires tomorrow</span>',
  },
  {
    ...status, name: "fluent-status-error",
    example: '<span className="fluent-status-error rounded-sm px-1">Import failed</span>',
  },
  {
    family: "Action", name: "fluent-link", target: "Anchor with an href", properties: "Text color and underline",
    states: "Press uses the normal foreground. Hover uses link hover ink. Disabled links require app handling.",
    compatible: "fluent-focus on a background, card or popover",
    limitations: "Keep paired ink on inverted surfaces. Stock field descriptions already style links.",
    example: '<a href="/settings" className="fluent-link fluent-focus">Review settings</a>',
  },
  { ...action, name: "fluent-interactive", target: "Opaque button", example: toggle },
  {
    ...action, name: "fluent-interactive-subtle", target: "Transparent button",
    example: '<button type="reset" className="fluent-interactive-subtle fluent-focus rounded-md px-3 py-2">Reset</button>',
  },
  {
    ...focus, name: "fluent-focus", properties: "Outer outline with a 2 px offset",
    example: '<a href="/reports" className="fluent-link fluent-focus">All reports</a>',
  },
  { ...focus, name: "fluent-focus-inset", properties: "Inner outline for clipped edges", example: toggle },
] as const satisfies readonly Treatment[];
